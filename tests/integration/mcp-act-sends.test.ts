import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError as PermErr } from "@/lib/errors";
import { runAct } from "@/server/mcp/act/run-act";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeVaultUser } from "./helpers/make-vault-user";

import { remindDraft } from "@/server/forms/remind-draft";
import { remindSigners } from "@/server/esigning/remind-signers";
import { remindFormDraftTool } from "@/server/mcp/tools/remind-form-draft";
import { remindSignersTool } from "@/server/mcp/tools/remind-signers";
import { sendDocumentRequestTool } from "@/server/mcp/tools/send-document-request";
import { sendRequestReminderTool } from "@/server/mcp/tools/send-request-reminder";
import { sendViaSmtp } from "@/lib/mail/send-via-smtp";
import { sendManualRequestReminder } from "@/server/requests/send-manual-request-reminder";

// Mail never leaves the test box: outbox mode, and SMTP is replaced by a mock.
vi.mock("@/lib/mail/send-via-smtp", () => ({ sendViaSmtp: vi.fn() }));
// The failed-delivery tests run in smtp mode with this stand-in, so the mock above decides which mails fail.
vi.mock("@/lib/mail/load-smtp-settings", () => ({ loadSmtpSettings: vi.fn(async () => ({})) }));

const GRANTS: [string, "CREATE" | "READ" | "UPDATE"][] = [
  ["vault", "CREATE"], ["vault", "READ"], ["vault", "UPDATE"], ["contacts", "READ"], ["esigning", "UPDATE"], ["forms", "READ"], ["forms", "UPDATE"],
];

let db: PrismaClient;
let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let loneCompany: { id: string };
let sentRequestId = "";

const agent = (extra: Partial<Ctx> = {}): Ctx => ({ ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)", ...extra });

async function makePerson(companyId: string, fullName: string, email: string, isPrimary: boolean) {
  const workspaceId = staff.workspaceId;
  const contact = await db.contact.create({ data: { workspaceId, fullName, firstName: fullName.split(" ")[0], lastName: "Test" } });
  await db.companyContact.create({ data: { workspaceId, companyId, contactId: contact.id, relationship: "Director", isPrimary } });
  await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  return contact.id;
}

// The error a call ends with, or null when it succeeded.
async function errorOf(call: () => Promise<unknown>): Promise<Error | null> {
  try {
    await call();
    return null;
  } catch (err) {
    return err as Error;
  }
}


beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-act-sends-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  staff = await makeVaultUser("act-sends", GRANTS);
  loneCompany = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200000003Y", name: "Lone Tree Pte. Ltd." } });
  await makePerson(staff.company.id, "Mei Ling Tan", "mei.ling@kopilane.example", true);
  await makePerson(staff.company.id, "Siti Rahman", "siti@kopilane.example", false);
  await makePerson(loneCompany.id, "Arun Nair", "arun@lonetree.example", false);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

describe("send_document_request", () => {
  it("mails only the company's primary contacts and moves the request to waiting", async () => {
    const out = (await runAct(agent(), sendDocumentRequestTool, {
      companyId: staff.company.id,
      items: ["Bank statement"],
      message: "Please send this year's bank statement.",
      idempotencyKey: "docreq-key-0001",
    }, "stub-token")) as { requestId: string; sent: boolean; emailedContactIds: string[]; failedContactIds: string[] };
    sentRequestId = out.requestId;
    expect(out.sent).toBe(true);
    expect(out.failedContactIds).toEqual([]);
    expect(out.emailedContactIds).toHaveLength(1);
    const recipients = await db.documentRequestRecipient.findMany({ where: { requestId: out.requestId }, select: { email: true } });
    expect(recipients.map((r) => r.email)).toEqual(["mei.ling@kopilane.example"]);
    const mailed = await db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId, to: { has: "siti@kopilane.example" } } });
    expect(mailed).toHaveLength(0);
    const request = await db.clientRequest.findUniqueOrThrow({ where: { id: out.requestId } });
    expect(request.status).toBe("REQUEST_WAITING_CLIENT");
  });

  it("returns, and does not throw, when only some primary contacts could be emailed", async () => {
    const twin = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200000004Z", name: "Twin Tree Pte. Ltd." } });
    const first = await makePerson(twin.id, "Aisha Binte Karim", "aisha@twintree.example", true);
    const second = await makePerson(twin.id, "Bala Krishnan", "bala@twintree.example", true);
    process.env.MAIL_MODE = "smtp";
    try {
      vi.mocked(sendViaSmtp).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("down"));
      const out = (await runAct(agent(), sendDocumentRequestTool, { companyId: twin.id, items: ["Deed"] }, "stub-token")) as {
        requestId: string; sent: boolean; emailedContactIds: string[]; failedContactIds: string[]; note?: string;
      };
      expect(out.sent).toBe(true);
      expect([...out.emailedContactIds, ...out.failedContactIds].sort()).toEqual([first, second].sort());
      expect(out.emailedContactIds).toHaveLength(1);
      expect(out.failedContactIds).toHaveLength(1);
      expect(out.note).toContain("Do not create it again");
      expect(out.note).toContain("A person has to follow up");
      expect((await db.clientRequest.findUniqueOrThrow({ where: { id: out.requestId } })).status).toBe("REQUEST_WAITING_CLIENT");
      expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId, companyId: twin.id } })).toBe(1);
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
  });

  it("refuses a company with no primary contact", async () => {
    const err = await errorOf(() => sendDocumentRequestTool.run(agent(), { companyId: loneCompany.id, items: ["Bank statement"] }));
    expect(err?.message).toBe("This company has no primary contact with an email on file.");
  });

  it("refuses an agent without the act, with the old message, and leaves no draft behind", async () => {
    const before = await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } });
    const err = await errorOf(() => sendDocumentRequestTool.run(agent(), { companyId: staff.company.id, items: ["Pay slip"] }));
    expect(err).toBeInstanceOf(PermErr);
    expect(err?.message).toBe("Agents cannot change vault documents directly.");
    expect(await db.clientRequest.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
  });
});

describe("send_request_reminder", () => {
  it("sends one reminder for the agent's request and a second inside 24 hours is refused", async () => {
    const out = (await runAct(agent(), sendRequestReminderTool, { requestId: sentRequestId, idempotencyKey: "reminder-key-0001" }, "stub-token")) as { sent: number };
    expect(out.sent).toBe(1);
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, subject: { startsWith: "Reminder:" } } });
    expect(mail.to).toEqual(["mei.ling@kopilane.example"]);
    expect(mail.textBody).toContain("This is a reminder.");
    const err = await errorOf(() => sendRequestReminderTool.run(agent({ agentAct: "send_request_reminder" }), { requestId: sentRequestId }));
    expect(err).toBeInstanceOf(ConflictError);
    expect(err?.message).toBe("A reminder for this request was already sent in the last 24 hours.");
  });

  it("writes the 24-hour audit row before mailing, so a total failure uses up the window and says so", async () => {
    const out = (await runAct(agent(), sendDocumentRequestTool, { companyId: staff.company.id, items: ["Lease"] }, "stub-token")) as { requestId: string };
    await db.documentRequestRecipient.create({ data: { workspaceId: staff.workspaceId, requestId: out.requestId, name: "Siti Rahman", email: "siti@kopilane.example" } });
    const ctx = agent({ agentAct: "send_request_reminder" });
    const audits = () => db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_REQUEST_REMINDER_SENT", resourceId: out.requestId } });
    process.env.MAIL_MODE = "smtp";
    try {
      vi.mocked(sendViaSmtp).mockRejectedValueOnce(new Error("down")).mockRejectedValueOnce(new Error("down"));
      const none = await sendManualRequestReminder(ctx, out.requestId);
      expect(none.sent).toBe(0);
      expect(none.failedRecipients).toEqual(["Mei Ling Tan", "Siti Rahman"]);
      expect(none.note).toContain("24-hour window");
      expect(none.note).toContain("A person must follow up");
      expect(await audits()).toBe(1);
      const again = await errorOf(() => sendManualRequestReminder(ctx, out.requestId));
      expect(again?.message).toBe("A reminder for this request was already sent in the last 24 hours.");
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
  });

  it("reports a partial failure by name and records one audit row", async () => {
    const out = (await runAct(agent(), sendDocumentRequestTool, { companyId: staff.company.id, items: ["Deed"] }, "stub-token")) as { requestId: string };
    await db.documentRequestRecipient.create({ data: { workspaceId: staff.workspaceId, requestId: out.requestId, name: "Siti Rahman", email: "siti@kopilane.example" } });
    process.env.MAIL_MODE = "smtp";
    try {
      vi.mocked(sendViaSmtp).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("down"));
      const partial = await sendManualRequestReminder(agent({ agentAct: "send_request_reminder" }), out.requestId);
      expect(partial).toEqual({ sent: 1, failedRecipients: ["Siti Rahman"], maybeSentRecipients: [] });
      expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_REQUEST_REMINDER_SENT", resourceId: out.requestId } })).toBe(1);
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
  });

  it("refuses a request whose items are all received", async () => {
    const out = (await runAct(agent(), sendDocumentRequestTool, { companyId: staff.company.id, items: ["Pay slip"] }, "stub-token")) as { requestId: string };
    await db.documentRequestItem.updateMany({ where: { requestId: out.requestId }, data: { status: "RECEIVED" } });
    const err = await errorOf(() => sendManualRequestReminder(agent({ agentAct: "send_request_reminder" }), out.requestId));
    expect(err).toBeInstanceOf(ConflictError);
    expect(err?.message).toBe("Every item on this request is already received, so there is nothing to remind.");
  });

  it("refuses a cancelled request", async () => {
    const out = (await runAct(agent(), sendDocumentRequestTool, { companyId: staff.company.id, items: ["Tax return"] }, "stub-token")) as { requestId: string };
    await db.clientRequest.update({ where: { id: out.requestId }, data: { status: "REQUEST_CANCELLED" } });
    const err = await errorOf(() => sendRequestReminderTool.run(agent({ agentAct: "send_request_reminder" }), { requestId: out.requestId }));
    expect(err?.message).toBe("Only a sent, open request can be reminded.");
  });

  it("refuses an agent without the act, with the old message", async () => {
    const err = await errorOf(() => sendManualRequestReminder(agent(), sentRequestId));
    expect(err).toBeInstanceOf(PermErr);
    expect(err?.message).toBe("Agents cannot send reminders directly. A person has to do this.");
  });
});

describe("remind_signers and remind_form_draft", () => {
  it("refuse an agent without the act", async () => {
    const signers = await errorOf(() => remindSigners(agent(), { envelopeId: "no-such-envelope" }));
    expect(signers?.message).toBe("Agents cannot send signing reminders. A person has to do this.");
    const draft = await errorOf(() => remindDraft(agent(), { formId: "no-such-form", draftId: "no-such-draft" }));
    expect(draft).toBeInstanceOf(PermErr);
  });

  it("pass the guard for their own act tool and fail later on the made-up ids", async () => {
    const signers = await errorOf(() => remindSignersTool.run(agent({ agentAct: "remind_signers" }), { envelopeId: "no-such-envelope" }));
    expect(signers).not.toBeInstanceOf(PermErr);
    const draft = await errorOf(() => remindFormDraftTool.run(agent({ agentAct: "remind_form_draft" }), { formId: "no-such-form", draftId: "no-such-draft" }));
    expect(draft).not.toBeInstanceOf(PermErr);
  });
});
