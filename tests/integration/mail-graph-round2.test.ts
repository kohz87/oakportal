import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { ConflictError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { sendMail } from "@/lib/mail/send-mail";
import { sendClientEmail } from "@/server/communication/send-client-email";
import { draftExpiresAt } from "@/server/forms/draft-expiry";
import { remindDraft } from "@/server/forms/remind-draft";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { loadRequestSummaries } from "@/server/requests/load-request-summaries";
import { resendFailedRecipients } from "@/server/requests/resend-failed-recipients";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Fix round 2 of 9.1: the draft reminder's single-send guarantee, the "may have been sent" paths of the client email and the resend,
// and one workspace's Graph sending never reaching another workspace's mail.
const PATH = "/users/:mailbox/sendMail";
const savedMode = process.env.MAIL_MODE;
let storageDir: string;
const staffs: { workspaceId: string }[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-graph-r2-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});

beforeEach(() => {
  clearTokenCache();
  delete process.env.MAIL_MODE;
});
afterEach(() => expectAllScripted());

afterAll(async () => {
  for (const staff of staffs) await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  if (savedMode === undefined) delete process.env.MAIL_MODE;
  else process.env.MAIL_MODE = savedMode;
});

async function turnGraphOn(workspaceId: string) {
  await db.connector.create({
    data: {
      workspaceId,
      type: "SHAREPOINT",
      name: "Microsoft 365",
      provider: "microsoft-365",
      isDefault: true,
      configEncrypted: encryptText(
        JSON.stringify({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "m365-secret-made-up", mailbox: "office@firm.example", sendMail: true }),
      ),
    },
  });
}

const timeout = () => {
  throw new DOMException("The operation timed out.", "TimeoutError");
};

async function staffWith(label: string, grants: Parameters<typeof makeVaultUser>[1], graph = true) {
  const staff = await makeVaultUser(label, grants);
  staffs.push(staff);
  if (graph) await turnGraphOn(staff.workspaceId);
  return staff;
}

async function addPerson(workspaceId: string, companyId: string, name: string, email: string) {
  const contact = await db.contact.create({ data: { workspaceId, fullName: name, firstName: name } });
  await db.companyContact.create({ data: { workspaceId, companyId, contactId: contact.id, relationship: "Director" } });
  await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  return contact.id;
}

describe("remindDraft keeps one send per draft while the mail is going out", () => {
  const GRANTS: [string, "READ" | "UPDATE"][] = [["forms", "READ"], ["forms", "UPDATE"]];

  async function draftOf(staff: { workspaceId: string }) {
    const suffix = randomBytes(4).toString("hex");
    const form = await db.form.create({
      data: { workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "hl-" + suffix, publicId: "hl-" + suffix, status: "PUBLISHED" },
    });
    const draft = await db.formDraft.create({
      data: {
        workspaceId: staff.workspaceId,
        formId: form.id,
        respondentName: "Mei Ling",
        respondentEmail: "mei.ling@example.test",
        draftTokenHash: randomBytes(16).toString("hex"),
        draftTokenEncrypted: encryptText("token-" + randomBytes(6).toString("hex")),
        answers: {},
        expiresAt: draftExpiresAt(new Date()),
      },
    });
    return { formId: form.id, draftId: draft.id };
  }
  const audit = (workspaceId: string, draftId: string, action: string) => db.auditLog.count({ where: { workspaceId, action, resourceId: draftId } });

  it("two calls at once send exactly one mail and the other gets a ConflictError", async () => {
    const staff = await staffWith("m365-remind-race", GRANTS);
    const ref = await draftOf(staff);
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    // Every request waits, so the first send is still going out when the second call starts.
    vi.stubGlobal("fetch", async (...args: Parameters<typeof fake.fetch>) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      return fake.fetch(...args);
    });
    const results = await Promise.allSettled([remindDraft(staff.ctx, ref), remindDraft(staff.ctx, ref)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.reason).toBeInstanceOf(ConflictError);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDED")).toBe(1);
  });

  it("a send that certainly failed is written as FAILED and the next call sends", async () => {
    const staff = await staffWith("m365-remind-fail", GRANTS);
    const ref = await draftOf(staff);
    installFakeGraph().on("POST", PATH, graphErrorReply(403, "ErrorAccessDenied"));
    await expect(remindDraft(staff.ctx, ref)).rejects.toMatchObject({ code: "MAIL_GRAPH_FAILED" });
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDED")).toBe(1);
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDER_FAILED")).toBe(1);
    const failed = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_REMINDER_FAILED", resourceId: ref.draftId } });
    expect(failed.after).toMatchObject({ formId: ref.formId, draftId: ref.draftId });
    clearTokenCache();
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    await remindDraft(staff.ctx, ref);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
    await expect(remindDraft(staff.ctx, ref)).rejects.toBeInstanceOf(ConflictError);
  });

  it("a send that may have gone out counts as sent and blocks the next call", async () => {
    const staff = await staffWith("m365-remind-maybe", GRANTS);
    const ref = await draftOf(staff);
    const fake = installFakeGraph().on("POST", PATH, timeout);
    expect(await remindDraft(staff.ctx, ref)).toEqual({ maybeSent: true });
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDER_MAYBE_SENT")).toBe(1);
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDED")).toBe(1);
    expect(await audit(staff.workspaceId, ref.draftId, "FORM_DRAFT_REMINDER_FAILED")).toBe(0);
    await expect(remindDraft(staff.ctx, ref)).rejects.toBeInstanceOf(ConflictError);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });
});

describe("a Graph send that may have gone out", () => {
  it("sendClientEmail reports the contact as maybe sent and says so in the audit and the record", async () => {
    const staff = await staffWith("m365-client-maybe", [["communication", "CREATE"], ["contacts", "READ"]]);
    const mei = await addPerson(staff.workspaceId, staff.company.id, "Mei Ling Tan", "mei.ling@kopilane.example");
    const fake = installFakeGraph().on("POST", PATH, timeout);
    const result = await sendClientEmail(staff.ctx, { companyId: staff.company.id, contactIds: [mei], subject: "Your filing is due", body: "Hello Mei Ling." });
    expect(result).toMatchObject({ sentTo: 0, emailedContactIds: [], failedContactIds: [], maybeSentContactIds: [mei] });
    expect(result.note).toContain("may have been sent");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_FAILED" } });
    expect(audit.summary).toContain("may have been sent");
    const row = await db.communication.findUniqueOrThrow({ where: { id: result.communicationId } });
    expect(row.body).toContain("May have been sent to (check Sent Items): Mei Ling Tan");
    expect(row.body).not.toContain("Not delivered");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("resendFailedRecipients neither offers nor resends a recipient whose send may have gone out", async () => {
    const staff = await staffWith("m365-resend-maybe", [["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]], false);
    const a = await addPerson(staff.workspaceId, staff.company.id, "Mei Ling Tan", "mei.ling@kopilane.example");
    const b = await addPerson(staff.workspaceId, staff.company.id, "Daniel Koh", "daniel@harbourline.example");
    const created = await createDocumentRequest(staff.ctx, {
      companyId: staff.company.id, message: null, dueDate: null, reminderIntervalDays: 3, recipientContactIds: [a, b], items: ["Bank statement"],
    });
    await turnGraphOn(staff.workspaceId);
    const to = (body: unknown) => (body as { message: { toRecipients: { emailAddress: { address: string } }[] } }).message.toRecipients[0]!.emailAddress.address;
    installFakeGraph().on("POST", PATH, (request) => (to(request.body) === "daniel@harbourline.example" ? graphErrorReply(403, "ErrorAccessDenied") : { status: 202 }));
    await expect(sendDocumentRequest(staff.ctx, created.id)).rejects.toThrow(/not every recipient/);
    clearTokenCache();
    const fake = installFakeGraph().on("POST", PATH, timeout);
    await expect(resendFailedRecipients(staff.ctx, created.id)).rejects.toThrow(/may have been sent/);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
    const resendAudit = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_REQUEST_SENT", resourceId: created.id }, orderBy: { at: "desc" } });
    expect(resendAudit[0]?.summary).toContain("may have been sent");
    const [summary] = await loadRequestSummaries(staff.ctx, { requestId: created.id });
    expect(summary?.unsentRecipientNames).toEqual([]);
    await expect(resendFailedRecipients(staff.ctx, created.id)).rejects.toThrow(/already been emailed/);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });
});

describe("two workspaces", () => {
  it("a mail from the workspace without Graph sending goes to the outbox and makes no Graph request", async () => {
    const a = await staffWith("m365-ws-a", [["forms", "READ"]]);
    const b = await staffWith("m365-ws-b", [["forms", "READ"]], false);
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    const msg = { to: ["alice@firm.example"], subject: "Reminder", text: "Hello Alice" };
    expect((await sendMail(b.ctx, msg)).mode).toBe("outbox");
    expect(fake.requests).toHaveLength(0);
    expect((await sendMail(a.ctx, msg)).mode).toBe("graph");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: b.workspaceId, transport: "outbox" } })).toBe(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: a.workspaceId, transport: "graph" } })).toBe(1);
  });
});
