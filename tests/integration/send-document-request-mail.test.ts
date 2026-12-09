import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError } from "@/lib/errors";

// Mail to "maybe." may have been sent, to "bad." fails for certain; everything else goes to the outbox as usual.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  return {
    ...original,
    sendMail: (ctx: Ctx, msg: { to: string[] }) => {
      if (msg.to.some((a) => a.startsWith("maybe."))) return Promise.reject(new AppError("The mail may have been sent.", "MAIL_GRAPH_MAYBE_SENT", 502));
      if (msg.to.some((a) => a.startsWith("bad."))) return Promise.reject(new Error("Mailbox rejected"));
      return original.sendMail(ctx, msg as never);
    },
  };
});

import { createDocumentRequest } from "@/server/requests/create-document-request";
import { PartialSendError } from "@/server/requests/partial-send-error";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
const workspaces: string[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-send-request-mail-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
});

async function draftTo(label: string, emails: string[]) {
  const staff = await makeVaultUser(label, [["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]]);
  workspaces.push(staff.workspaceId);
  const contactIds: string[] = [];
  for (const email of emails) {
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "ZZ " + email, firstName: "ZZ", lastName: "Test" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
    contactIds.push(contact.id);
  }
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id,
    message: "ZZ Test Pte. Ltd. year-end documents.",
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: contactIds,
    items: ["Bank statement"],
  });
  return { staff, requestId: created.id };
}

const notified = async (requestId: string) =>
  (await db.documentRequestRecipient.findMany({ where: { requestId } })).filter((r) => r.notifiedAt).map((r) => r.email).sort();

describe("sendDocumentRequest when a mail may have been sent", () => {
  it("keeps the claim of a maybe-sent recipient and says so, while a failed one stays open for Send again", async () => {
    const { staff, requestId } = await draftTo("send-req-mixed", ["ok@firm.example", "maybe.one@firm.example", "bad.two@firm.example"]);
    const err = await sendDocumentRequest(staff.ctx, requestId).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PartialSendError);
    const partial = err as PartialSendError;
    expect(partial.deliveredEmails).toEqual(["ok@firm.example"]);
    expect(partial.maybeSentEmails).toEqual(["maybe.one@firm.example"]);
    expect(partial.failedEmails).toEqual(["bad.two@firm.example"]);
    expect(partial.message).toContain("may have been sent");
    expect(partial.message).toContain("Sent Items");
    expect(await notified(requestId)).toEqual(["maybe.one@firm.example", "ok@firm.example"]);
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).sentAt).not.toBeNull();
  });

  it("does not release the request when the only mail may have been sent", async () => {
    const { staff, requestId } = await draftTo("send-req-maybe-only", ["maybe.only@firm.example"]);
    await expect(sendDocumentRequest(staff.ctx, requestId)).rejects.toBeInstanceOf(PartialSendError);
    expect((await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } })).sentAt).not.toBeNull();
    expect(await notified(requestId)).toEqual(["maybe.only@firm.example"]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "DOCUMENT_REQUEST_SENT", resourceId: requestId } });
    expect(audit.summary).toContain("to 0 recipient(s); 1 may have been sent");
    expect(audit.summary).toContain("Sent Items");
  });

  it("still releases the request when every mail fails for certain", async () => {
    const { staff, requestId } = await draftTo("send-req-all-bad", ["bad.one@firm.example"]);
    await expect(sendDocumentRequest(staff.ctx, requestId)).rejects.toThrow("Mailbox rejected");
    const row = await db.clientRequest.findUniqueOrThrow({ where: { id: requestId } });
    expect(row.sentAt).toBeNull();
    expect(row.status).toBe("REQUEST_PENDING");
    expect(await notified(requestId)).toEqual([]);
  });

  it("sends a clean request to everyone", async () => {
    const { staff, requestId } = await draftTo("send-req-clean", ["a@firm.example", "b@firm.example"]);
    expect((await sendDocumentRequest(staff.ctx, requestId)).sent).toBe(2);
    expect(await notified(requestId)).toEqual(["a@firm.example", "b@firm.example"]);
  });
});
