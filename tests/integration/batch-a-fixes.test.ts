import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { discardDraftRequest } from "@/server/requests/discard-draft-request";
import { markItemReceived } from "@/server/requests/mark-item-received";
import { runClientUpload } from "@/server/requests/public/run-client-upload";
import { UPLOAD_IP_RATE_RULE } from "@/server/requests/public/check-upload-ip-limit";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { sendRequestReminder } from "@/server/requests/send-request-reminder";
import { decideVaultDuplicate } from "@/server/vault/decide-vault-duplicate";
import { loadVaultStatusCounts } from "@/server/vault/load-vault-status-counts";
import { PDF_TEXT_PAGE_LIMIT, readPdfPages } from "@/server/vault/read-pdf-pages";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-batch-a-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: ["vault", "READ" | "CREATE" | "UPDATE"][] = [
  ["vault", "READ"],
  ["vault", "CREATE"],
  ["vault", "UPDATE"],
];

async function draftRequest(label: string) {
  const staff = await makeVaultUser(label, GRANTS);
  const contact = await db.contact.create({
    data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" },
  });
  await db.companyContact.create({
    data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" },
  });
  await db.contactDetail.create({
    data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true },
  });
  const created = await createDocumentRequest(staff.ctx, {
    companyId: staff.company.id,
    message: null,
    dueDate: null,
    reminderIntervalDays: 3,
    recipientContactIds: [contact.id],
    items: ["Bank statement"],
  });
  return { staff, requestId: created.id };
}

describe("request sending and receipts", () => {
  it("sends once, refuses a second send, and refuses a cancelled request", async () => {
    const r = await draftRequest("ba-send");
    const results = await Promise.allSettled([sendDocumentRequest(r.staff.ctx, r.requestId), sendDocumentRequest(r.staff.ctx, r.requestId)]);
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: r.staff.workspaceId } })).toBe(1);
    await db.clientRequest.update({ where: { id: r.requestId }, data: { status: "REQUEST_RESOLVED" } });
    await expect(sendDocumentRequest(r.staff.ctx, r.requestId)).rejects.toBeInstanceOf(ConflictError);
    await deleteTestWorkspace(db, r.staff.workspaceId);
  });

  it("refuses to mark an item of an unsent draft received, and agents cannot send", async () => {
    const r = await draftRequest("ba-draft");
    const item = await db.documentRequestItem.findFirstOrThrow({ where: { requestId: r.requestId } });
    await expect(markItemReceived(r.staff.ctx, item.id)).rejects.toBeInstanceOf(ConflictError);
    await expect(sendDocumentRequest({ ...r.staff.ctx, actor: "agent" }, r.requestId)).rejects.toBeInstanceOf(PermissionError);
    await deleteTestWorkspace(db, r.staff.workspaceId);
  });

  it("discards an unsent draft only", async () => {
    const r = await draftRequest("ba-discard");
    expect(await discardDraftRequest(r.staff.ctx, r.requestId)).toBe(true);
    expect(await db.clientRequest.count({ where: { id: r.requestId } })).toBe(0);
    const sent = await draftRequest("ba-discard-sent");
    await sendDocumentRequest(sent.staff.ctx, sent.requestId);
    expect(await discardDraftRequest(sent.staff.ctx, sent.requestId)).toBe(false);
    await deleteTestWorkspace(db, r.staff.workspaceId);
    await deleteTestWorkspace(db, sent.staff.workspaceId);
  });

  it("sends a due reminder once, and none when it is not due", async () => {
    const r = await draftRequest("ba-remind");
    await sendDocumentRequest(r.staff.ctx, r.requestId);
    const now = new Date();
    expect((await sendRequestReminder(r.staff.ctx, r.requestId, now)).sent).toBe(0);
    await db.clientRequest.update({ where: { id: r.requestId }, data: { nextReminderAt: new Date(now.getTime() - 1000) } });
    const runs = await Promise.all([sendRequestReminder(r.staff.ctx, r.requestId, now), sendRequestReminder(r.staff.ctx, r.requestId, now)]);
    expect(runs.map((x) => x.sent).sort()).toEqual([0, 1]);
    const after = await db.clientRequest.findFirstOrThrow({ where: { id: r.requestId } });
    expect(after.nextReminderAt!.getTime()).toBeGreaterThan(now.getTime());
    await deleteTestWorkspace(db, r.staff.workspaceId);
  });

  it("throttles an address that has used up its upload allowance, before looking at the token", async () => {
    const ip = "203.0.113." + Math.floor(Math.random() * 200);
    await db.authAttempt.createMany({ data: Array.from({ length: UPLOAD_IP_RATE_RULE.limit }, () => ({ key: "upload:ip:" + ip })) });
    const token = "y".repeat(40);
    expect(await runClientUpload(token, new FormData(), ip)).toBe("/r/" + token + "?msg=rate");
    await db.authAttempt.deleteMany({ where: { key: "upload:ip:" + ip } });
  });
});

describe("vault duplicates, counts and PDF limits", () => {
  it("flags a duplicate only within the same company, and a decision needs a still-suspected copy", async () => {
    const staff = await makeVaultUser("ba-dup", GRANTS);
    const other = await db.company.create({
      data: { workspaceId: staff.workspaceId, uen: "201998877H", name: "Harbourline Logistics Pte. Ltd." },
    });
    const bytes = new Uint8Array(makePngBytes(30, 30));
    const up = (companyId: string | null) =>
      uploadVaultDocument(staff.ctx, { file: { name: "Scan.png", type: "", bytes }, companyId, source: "STAFF" });
    const first = await up(staff.company.id);
    expect((await up(other.id)).duplicateOfId).toBeNull();
    expect((await up(null)).duplicateOfId).toBeNull();
    expect((await up(null)).duplicateOfId).not.toBeNull();
    const dup = await up(staff.company.id);
    expect(dup.duplicateOfId).toBe(first.documentId);
    await decideVaultDuplicate(staff.ctx, { documentId: dup.documentId, decision: "REJECT_DUPLICATE" });
    await expect(
      decideVaultDuplicate(staff.ctx, { documentId: dup.documentId, decision: "REJECT_DUPLICATE" }),
    ).rejects.toBeInstanceOf(ConflictError);
    const counts = await loadVaultStatusCounts(staff.ctx);
    expect(counts.all).toBe(5);
    expect(counts.duplicates).toBe(1);
    await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("stores pages past the text limit without text and flags it", async () => {
    const bytes = await makePdfBytes(Array.from({ length: PDF_TEXT_PAGE_LIMIT + 2 }, (_, i) => "Page " + (i + 1)));
    const read = await readPdfPages(bytes);
    if (read.kind !== "ok") throw new Error("expected ok");
    expect(read.pages).toHaveLength(PDF_TEXT_PAGE_LIMIT + 2);
    expect(read.textTruncated).toBe(true);
    expect(read.pages[0]?.text).toBe("Page 1");
    expect(read.pages[PDF_TEXT_PAGE_LIMIT]?.text).toBeNull();
  });
});
