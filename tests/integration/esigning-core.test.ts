import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { hashSigningToken } from "@/server/esigning/hash-signing-token";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { getEnvelopeDocumentFile } from "@/server/esigning/get-envelope-document-file";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { removeEnvelopeDocument } from "@/server/esigning/remove-envelope-document";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { requestAccessCode } from "@/server/esigning/public/request-access-code";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Mail is written to the test outbox but reported as sent by smtp, so the emailed path is covered with no network.
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return { ...original, sendMail: leaving(original.sendMail) };
});

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});

afterAll(() => {
  delete process.env.APP_PUBLIC_URL;
});

async function twoPagePdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  pdf.addPage([595, 842]);
  return pdf.save();
}

function tokenFrom(url: string): string {
  return decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));
}

describe("e-signing core, from draft to void", () => {
  it("builds a draft, sends it with hashed and encrypted links, and voids it", async () => {
    const staff = await makeVaultUser("esign-core", GRANTS);
    const ctx = staff.ctx;
    const agent = { ...ctx, actor: "agent" as const };
    try {
      const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Engagement letter 2026", companyId: staff.company.id, message: "Please sign." });
      const added = await addEnvelopeDocument(ctx, {
        envelopeId,
        source: { kind: "UPLOAD", file: { name: "Engagement letter.pdf", bytes: await twoPagePdf() } },
      });
      expect(added.pageCount).toBe(2);

      const signers = await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: "SEQUENTIAL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [added.envelopeDocumentId] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [added.envelopeDocumentId] },
          { name: "Copy to Accounts", email: "accounts@kopi.example", type: "CC", documentIds: [] },
        ],
      });
      expect(signers.recipients).toHaveLength(3);
      const [first, second] = signers.recipients;

      const placed = await autoPlaceSignatureFields(ctx, { envelopeId });
      expect(placed.count).toBe(4);
      await setEnvelopeDelivery(ctx, {
        envelopeId,
        deliveryMethod: "SHARE_LINK",
        expiresAt: null,
        remindersEnabled: true,
        reminderEveryDays: 3,
        reminderMaxCount: 5,
        notifySignersOnCompletion: true,
        copyCcOnCompletion: true,
        attachCertificate: true,
        saveToSharePoint: false,
      });

      const check = await validateEnvelopeForSend(ctx, { envelopeId });
      expect(check).toEqual({ ok: true, problems: [], warnings: [] });

      await expect(sendEnvelope(agent, { envelopeId })).rejects.toBeInstanceOf(PermissionError);

      const sent = await sendEnvelope(ctx, { envelopeId });
      expect(sent.links).toHaveLength(1);
      expect(sent.links[0]?.recipientId).toBe(first?.id);
      expect(sent.links[0]?.url.startsWith("https://sign.kopi.example/s/")).toBe(true);
      const token = tokenFrom(sent.links[0]!.url);

      const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: first!.id } });
      expect(row.status).toBe("NOTIFIED");
      expect(row.accessTokenHash).toBe(hashSigningToken(token));
      expect(row.accessTokenHash).not.toContain(token);
      expect(row.accessTokenEncrypted).not.toContain(token);
      expect(decryptText(row.accessTokenEncrypted!)).toBe(token);

      const waiting = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: second!.id } });
      expect(waiting.status).toBe("QUEUED");
      expect(waiting.accessTokenHash).toBeNull();

      const again = await getRecipientLink(ctx, { envelopeId, recipientId: first!.id });
      expect(again.url).toBe(sent.links[0]!.url);

      const view = await getEnvelope(ctx, { envelopeId });
      expect(view).not.toHaveProperty("attachCertificate");
      expect(view.status).toBe("SENT");
      expect(JSON.stringify(view)).not.toContain(token);
      expect(view.recipients.find((r) => r.id === first!.id)?.linkAvailable).toBe(true);
      expect(view.recipients.find((r) => r.id === second!.id)?.linkAvailable).toBe(false);

      await expect(
        setEnvelopeRecipients(ctx, { envelopeId, signingOrder: "PARALLEL", recipients: [] }),
      ).rejects.toBeInstanceOf(ConflictError);

      await expect(voidEnvelope(agent, { envelopeId, reason: "Wrong client" })).rejects.toBeInstanceOf(PermissionError);
      await voidEnvelope(ctx, { envelopeId, reason: "Wrong client" });
      const voided = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
      expect(voided.status).toBe("VOIDED");
      expect(voided.voidReason).toBe("Wrong client");
      const cleared = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: first!.id } });
      expect(cleared.accessTokenHash).toBeNull();
      await expect(getRecipientLink(ctx, { envelopeId, recipientId: first!.id })).rejects.toBeInstanceOf(ConflictError);

      const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId }, orderBy: { createdAt: "asc" } });
      expect(events.map((e) => e.action)).toEqual(expect.arrayContaining(["CREATED", "SENT", "VOIDED"]));
      const audit = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, resource: "esigning", resourceId: envelopeId } });
      const actions = audit.map((row) => row.action);
      expect(actions).toEqual(expect.arrayContaining(["ESIGNING_ENVELOPE_SENT", "ESIGNING_ENVELOPE_VOIDED"]));
      expect(JSON.stringify(audit)).not.toContain(token);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});

describe("e-signing draft edits, resend and listing", () => {
  it("edits a draft, resends a link with a new hash, corrects an email and lists by tab and search", async () => {
    const staff = await makeVaultUser("esign-more", GRANTS);
    const ctx = staff.ctx;
    try {
      const bytes = await twoPagePdf();
      const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Share transfer 2026", companyId: staff.company.id });
      const doc = await addEnvelopeDocument(ctx, {
        envelopeId,
        source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } },
      });
      const file = await getEnvelopeDocumentFile(ctx, { envelopeId, envelopeDocumentId: doc.envelopeDocumentId });
      expect(file.name).toBe("Share transfer.pdf");
      expect(Buffer.from(file.bytes).equals(Buffer.from(bytes))).toBe(true);

      const set = await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] },
        ],
      });
      const [mei, ravi] = set.recipients;
      const fields = await setEnvelopeFields(ctx, {
        envelopeId,
        fields: [
          { envelopeDocumentId: doc.envelopeDocumentId, recipientId: mei!.id, page: 2, x: 0.1, y: 0.8, width: 0.3, height: 0.05, type: "SIGNATURE" },
          { envelopeDocumentId: doc.envelopeDocumentId, recipientId: ravi!.id, page: 2, x: 0.6, y: 0.8, width: 0.3, height: 0.05, type: "SIGNATURE" },
        ],
      });
      expect(fields.count).toBe(2);
      await expect(
        setEnvelopeFields(ctx, {
          envelopeId,
          fields: [{ envelopeDocumentId: doc.envelopeDocumentId, recipientId: mei!.id, page: 9, x: 0, y: 0, width: 0.2, height: 0.05, type: "SIGNATURE" }],
        }),
      ).rejects.toBeInstanceOf(ValidationError);

      await setEnvelopeDelivery(ctx, {
        envelopeId,
        deliveryMethod: "EMAIL",
        emailSubject: "Please sign the share transfer",
        emailMessage: "Kindly sign by Friday.",
        expiresAt: null,
        remindersEnabled: false,
        notifySignersOnCompletion: true,
        copyCcOnCompletion: false,
        attachCertificate: true,
        saveToSharePoint: false,
      });
      // Omitted email text is left alone.
      await setEnvelopeDelivery(ctx, {
        envelopeId,
        deliveryMethod: "EMAIL",
        remindersEnabled: false,
        notifySignersOnCompletion: true,
        copyCcOnCompletion: false,
        attachCertificate: true,
        saveToSharePoint: false,
      } as Parameters<typeof setEnvelopeDelivery>[1]);
      expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).message).toBe("Kindly sign by Friday.");

      const sent = await sendEnvelope(ctx, { envelopeId });
      expect(sent.emailFailed).toEqual([]);
      const before = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } });
      const oldHash = before.accessTokenHash;
      expect(oldHash).not.toBeNull();

      const resent = await resendToRecipient(ctx, { envelopeId, recipientId: mei!.id });
      expect(resent.emailed).toBe(true);
      // The signer's existing link is kept, not replaced.
      const after = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } });
      expect(after.accessTokenHash).toBe(oldHash);
      expect(after.accessTokenHash).toBe(hashSigningToken(tokenFrom(resent.url)));
      expect(decryptText(after.accessTokenEncrypted!)).toBe(tokenFrom(resent.url));
      expect(after.lastReminderAt).not.toBeNull();
      // A second resend inside the hour is refused, and no second mail goes out.
      const mailsBefore = await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, to: { has: "mei.ling@kopi.example" } } });
      await expect(resendToRecipient(ctx, { envelopeId, recipientId: mei!.id })).rejects.toBeInstanceOf(ConflictError);
      expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, to: { has: "mei.ling@kopi.example" } } })).toBe(mailsBefore);
      await expect(resendToRecipient(ctx, { envelopeId, recipientId: "missing-recipient" })).rejects.toBeInstanceOf(NotFoundError);

      // Five wrong codes lock the signer out of new codes; a staff resend does not lift the lock.
      await db.esigningEnvelopeRecipient.update({
        where: { id: mei!.id },
        data: { requiresAccessCode: true, accessCodeAttempts: 5, accessCodeHash: "stale-hash", accessCodeExpiresAt: new Date(Date.now() + 600_000), lastReminderAt: null },
      });
      const publicCtx = publicSigningCtx(staff.workspaceId, "Mei Ling Tan", mei!.id);
      await expect(requestAccessCode(publicCtx, { recipientId: mei!.id, ip: null })).rejects.toBeInstanceOf(ConflictError);
      const lockedVersion = (await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } })).sessionVersion;
      await resendToRecipient(ctx, { envelopeId, recipientId: mei!.id });
      const stillLocked = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } });
      expect(stillLocked.accessCodeAttempts).toBe(5);
      expect(stillLocked.accessCodeHash).toBe("stale-hash");
      expect(stillLocked.sessionVersion).toBe(lockedVersion);
      await expect(requestAccessCode(publicCtx, { recipientId: mei!.id, ip: null })).rejects.toBeInstanceOf(ConflictError);
      await db.esigningEnvelopeRecipient.update({
        where: { id: mei!.id },
        data: { requiresAccessCode: false, accessCodeAttempts: 0, accessCodeHash: null, accessCodeExpiresAt: null },
      });

      await db.esigningEnvelopeRecipient.update({
        where: { id: mei!.id },
        data: { accessCodeHash: "pending-code-hash", accessCodeExpiresAt: new Date(Date.now() + 600_000) },
      });
      const beforeFix = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } });
      await fixRecipientEmail(ctx, { envelopeId, recipientId: mei!.id, email: "meiling.tan@kopi.example" });
      const fixed = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: mei!.id } });
      expect(fixed.email).toBe("meiling.tan@kopi.example");
      expect(fixed.accessTokenHash).not.toBe(beforeFix.accessTokenHash);
      expect(fixed.accessTokenEncrypted).not.toBe(beforeFix.accessTokenEncrypted);
      expect(fixed.accessCodeHash).toBeNull();
      expect(fixed.accessCodeExpiresAt).toBeNull();
      expect(fixed.sessionVersion).toBe(beforeFix.sessionVersion + 1);
      // The new address has had nothing yet, so it can be sent the link straight away.
      expect(fixed.lastReminderAt).toBeNull();
      await resendToRecipient(ctx, { envelopeId, recipientId: mei!.id });

      // A read-only member and an agent cannot copy a working signing link.
      const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
      const reader = await makeUser({ name: "Ravi Kumar" });
      await makeMembership(reader.id, staff.workspaceId, role.id);
      const readerCtx = personCtx(reader.id, staff.workspaceId, role.id);
      await expect(getRecipientLink(readerCtx, { envelopeId, recipientId: mei!.id })).rejects.toBeInstanceOf(PermissionError);
      await expect(getRecipientLink({ ...ctx, actor: "agent" }, { envelopeId, recipientId: mei!.id })).rejects.toBeInstanceOf(PermissionError);

      const live = await listEnvelopes(ctx, { status: "wait", q: "share" });
      expect(live.rows.map((row) => row.id)).toEqual([envelopeId]);
      expect(live.counts.wait).toBe(1);
      expect(live.rows[0]?.signerCount).toBe(2);
      const none = await listEnvelopes(ctx, { status: "done", q: null });
      expect(none.rows).toEqual([]);
      const searched = await listEnvelopes(ctx, { status: "all", q: "nobody-by-this-name" });
      expect(searched.rows).toEqual([]);
      // The tab counts follow the search, so a search that finds nothing counts nothing.
      expect(searched.counts.all).toBe(0);

      await expect(removeEnvelopeDocument(ctx, { envelopeId, envelopeDocumentId: doc.envelopeDocumentId })).rejects.toBeInstanceOf(ConflictError);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("removes a document from a draft", async () => {
    const staff = await makeVaultUser("esign-remove", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Draft only" });
      const doc = await addEnvelopeDocument(staff.ctx, {
        envelopeId,
        source: { kind: "UPLOAD", file: { name: "Draft.pdf", bytes: await twoPagePdf() } },
      });
      await removeEnvelopeDocument(staff.ctx, { envelopeId, envelopeDocumentId: doc.envelopeDocumentId });
      expect(await db.esigningEnvelopeDocument.count({ where: { envelopeId } })).toBe(0);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});
