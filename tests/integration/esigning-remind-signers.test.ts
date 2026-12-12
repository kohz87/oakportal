import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { previewReminders } from "@/server/esigning/preview-reminders";
import { remindSigners } from "@/server/esigning/remind-signers";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Mail is written to the test outbox but reported as sent by smtp, so the emailed path is covered with no network.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return { ...original, sendMail: leaving(original.sendMail) };
});

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-remind-signers-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-remind", GRANTS);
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

describe("remind signers", () => {
  it("previews who would be emailed without sending, then who is skipped after the send", async () => {
    const { envelopeId } = await sentEnvelope();
    const before = await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId } });
    const plan = await previewReminders(staff.ctx, { envelopeId });
    expect(plan.send.map((signer) => signer.name)).toEqual(["Mei Ling Tan"]);
    expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId } })).toBe(before);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "MANUAL_REMINDER_SENT" } })).toBe(0);
    await remindSigners(staff.ctx, { envelopeId });
    const after = await previewReminders(staff.ctx, { envelopeId });
    expect(after.send).toEqual([]);
    expect(after.skipped).toEqual([expect.objectContaining({ name: "Mei Ling Tan", reason: "Emailed in the last hour" })]);
  });

  it("emails the existing link, keeps the lockout, and allows one run per hour", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientId }, data: { accessCodeAttempts: 5, accessCodeHash: "pending-hash" } });
    const before = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    const result = await remindSigners(staff.ctx, { envelopeId });
    expect(result).toEqual({ reminded: 1, emailFailed: [], maybeSent: [], skipped: [] });
    const after = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } });
    expect(after.accessTokenHash).toBe(before.accessTokenHash);
    expect(after.accessTokenEncrypted).toBe(before.accessTokenEncrypted);
    expect(after.sessionVersion).toBe(before.sessionVersion);
    expect(after.accessCodeAttempts).toBe(5);
    expect(after.accessCodeHash).toBe("pending-hash");
    expect(after.lastReminderAt).not.toBeNull();
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, subject: { startsWith: "Reminder:" } } });
    expect(mail.to).toEqual(["mei.ling@kopi.example"]);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_REMINDERS_SENT", resourceId: envelopeId } })).toBe(1);
    await expect(remindSigners(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("records a MANUAL_REMINDER_SENT envelope event that the automatic reminder cap does not count", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await remindSigners(staff.ctx, { envelopeId });
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId, action: "MANUAL_REMINDER_SENT" } })).toBe(1);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "REMINDER_SENT" } })).toBe(0);
  });

  it("does not use up the hour when no reminder could be delivered", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    process.env.MAIL_MODE = "smtp";
    try {
      expect(await remindSigners(staff.ctx, { envelopeId })).toEqual({ reminded: 0, emailFailed: ["Mei Ling Tan"], maybeSent: [], skipped: [] });
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_REMINDERS_SENT", resourceId: envelopeId } })).toBe(0);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } })).lastReminderAt).toBeNull();
    expect(await remindSigners(staff.ctx, { envelopeId })).toEqual({ reminded: 1, emailFailed: [], maybeSent: [], skipped: [] });
  });

  it("refuses an agent", async () => {
    const { envelopeId } = await sentEnvelope();
    await expect(remindSigners({ ...staff.ctx, actor: "agent", channel: "mcp" }, { envelopeId })).rejects.toBeInstanceOf(PermissionError);
  });
});
