import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { unlockRecipient } from "@/server/esigning/unlock-recipient";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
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
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-link-resent-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-link-resent", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

async function sentEnvelope(deliveryMethod: "EMAIL" | "SHARE_LINK" = "EMAIL") {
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
    envelopeId, deliveryMethod, expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  return { envelopeId, recipientId: set.recipients[0]!.id };
}

describe("resending a link and expired envelopes", () => {
  it("writes a LINK_RESENT event for the signer that the automatic reminder cap does not count", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    const result = await resendToRecipient(staff.ctx, { envelopeId, recipientId });
    expect(result.emailed).toBe(true);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId, action: "LINK_RESENT" } })).toBe(1);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "REMINDER_SENT" } })).toBe(0);
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId, action: "LINK_RESENT" } })).toBe(1);
  });

  it("refuses to resend, fix an email or unlock a signer once the envelope is past its expiry", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
    const corrected = await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "CORRECTED" } });
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toThrow(/expired/);
    await expect(fixRecipientEmail(staff.ctx, { envelopeId, recipientId, email: "mei.ling.tan@kopi.example" })).rejects.toThrow(/expired/);
    await expect(unlockRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toThrow(/expired/);
    await expect(getRecipientLink(staff.ctx, { envelopeId, recipientId })).rejects.toThrow(/expired/);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_LINK_COPIED" } })).toBe(0);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "CORRECTED" } })).toBe(corrected);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "LINK_RESENT" } })).toBe(0);
  });

  it("writes no LINK_RESENT event when nothing was emailed (a share-link envelope)", async () => {
    const { envelopeId, recipientId } = await sentEnvelope("SHARE_LINK");
    const result = await resendToRecipient(staff.ctx, { envelopeId, recipientId });
    expect(result.emailed).toBe(false);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "LINK_RESENT" } })).toBe(0);
  });

  it("records the acting staff member and their address on staff events", async () => {
    const ctx = { ...staff.ctx, ip: "203.0.113.7" };
    const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Share transfer 2026", companyId: staff.company.id });
    const created = await db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, action: "CREATED" } });
    expect(created.ipAddress).toBe("203.0.113.7");
    expect(created.actorUserId).toBe(staff.ctx.userId);
  });

  it("records { emailed: true } on a LINK_RESENT event", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    await resendToRecipient(staff.ctx, { envelopeId, recipientId });
    const event = await db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, action: "LINK_RESENT" } });
    expect(event.metadata).toEqual({ emailed: true });
  });

  it("shows an envelope past its expiry as Expired in the view, the list and its tabs before the expiry job runs", async () => {
    const { envelopeId } = await sentEnvelope();
    const open = await getEnvelope(staff.ctx, { envelopeId });
    expect(open.status).toBe("SENT");
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt: new Date(Date.now() - 60_000) } });
    expect((await getEnvelope(staff.ctx, { envelopeId })).status).toBe("EXPIRED");
    const all = await listEnvelopes(staff.ctx, { companyId: staff.company.id });
    expect(all.rows.find((row) => row.id === envelopeId)?.status).toBe("EXPIRED");
    const waiting = await listEnvelopes(staff.ctx, { companyId: staff.company.id, status: "wait" });
    expect(waiting.rows.some((row) => row.id === envelopeId)).toBe(false);
    const closed = await listEnvelopes(staff.ctx, { companyId: staff.company.id, status: "void" });
    expect(closed.rows.some((row) => row.id === envelopeId)).toBe(true);
    const searched = await listEnvelopes(staff.ctx, { companyId: staff.company.id, status: "EXPIRED", q: "Share transfer" });
    expect(searched.rows.some((row) => row.id === envelopeId)).toBe(true);
    expect(closed.counts.void).toBeGreaterThanOrEqual(1);
    expect(waiting.counts.wait).toBe(all.counts.wait);
  });
});
