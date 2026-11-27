import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { unlockRecipient } from "@/server/esigning/unlock-recipient";
import { lockAccessCode } from "@/server/esigning/public/lock-access-code";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-unlock-recipient-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-unlock", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

async function sentEnvelope() {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] }],
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: [{ envelopeDocumentId: doc.envelopeDocumentId, recipientId: set.recipients[0]!.id, page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05, type: "SIGNATURE" }],
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "EMAIL", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  return { envelopeId, recipientId: set.recipients[0]!.id };
}


const LOCKED = { accessCodeAttempts: 5, accessCodeHash: "pending-hash", accessCodeExpiresAt: new Date("2030-01-01T00:00:00Z") };

describe("unlock recipient", () => {
  it("lifts the lock, drops the code, ends sessions and is audited", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    const before = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    expect(await unlockRecipient(staff.ctx, { envelopeId, recipientId })).toEqual({ ok: true });
    const after = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    expect(after.accessCodeAttempts).toBe(0);
    expect(after.accessCodeHash).toBeNull();
    expect(after.accessCodeExpiresAt).toBeNull();
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
    expect(after.accessTokenHash).toBe(before.accessTokenHash);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SIGNER_UNLOCKED", resourceId: envelopeId } })).toBe(1);
    await expect(unlockRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("unlocks once when clicked twice at the same time (one audit row, one session bump)", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    const before = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    const results = await Promise.allSettled([unlockRecipient(staff.ctx, { envelopeId, recipientId }), unlockRecipient(staff.ctx, { envelopeId, recipientId })]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    const after = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
    const audits = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SIGNER_UNLOCKED", resourceId: envelopeId } });
    expect(audits).toHaveLength(1);
    expect(audits[0]!.summary).toContain("Signer unlocked");
    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: "CORRECTED" } });
    expect(events.filter((e) => (e.metadata as { change?: string } | null)?.change === "unlocked")).toHaveLength(1);
  });

  it("a lock write that was already in flight cannot re-lock the signer after an unlock", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    const lockInput = { recipientId, envelopeId, accessCodeHash: LOCKED.accessCodeHash, attempts: 5, ip: null, userAgent: null };
    await unlockRecipient(staff.ctx, { envelopeId, recipientId });
    expect(await lockAccessCode(staff.ctx, lockInput)).toBe(false);
    const after = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    expect(after.accessCodeAttempts).toBe(0);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "ACCESS_CODE_LOCKED" } })).toBe(0);
    // With the counter at the limit and the same code stored, the lock does go through.
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    expect(await lockAccessCode(staff.ctx, lockInput)).toBe(true);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } })).accessCodeHash).toBeNull();
  });

  it("refuses a signer who is not locked out", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await expect(unlockRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("needs esigning:update", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const user = await makeUser({ name: "Daniel Wong" });
    await makeMembership(user.id, staff.workspaceId, role.id);
    const reader = personCtx(user.id, staff.workspaceId, role.id);
    await expect(unlockRecipient(reader, { envelopeId, recipientId })).rejects.toBeInstanceOf(PermissionError);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } })).accessCodeAttempts).toBe(5);
  });

  it("refuses an agent", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    await expect(unlockRecipient({ ...staff.ctx, actor: "agent", channel: "mcp" }, { envelopeId, recipientId })).rejects.toBeInstanceOf(PermissionError);
  });

  it("stores a blank void reason as null", async () => {
    const { envelopeId } = await sentEnvelope();
    await voidEnvelope(staff.ctx, { envelopeId, reason: "   " });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).voidReason).toBeNull();
    const second = await sentEnvelope();
    await voidEnvelope(staff.ctx, { envelopeId: second.envelopeId });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: second.envelopeId } })).voidReason).toBeNull();
    const third = await sentEnvelope();
    await voidEnvelope(staff.ctx, { envelopeId: third.envelopeId, reason: "Wrong version" });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: third.envelopeId } })).voidReason).toBe("Wrong version");
  });

  it("refuses an envelope that is no longer live", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: LOCKED });
    await voidEnvelope(staff.ctx, { envelopeId, reason: "Wrong version" });
    await expect(unlockRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toBeInstanceOf(ConflictError);
  });
});
