import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { canonicalJson } from "@/server/rules/canonical-json";
import { loadEnvelope } from "./load-envelope";

// A fingerprint of everything a send depends on: the envelope's text and delivery settings, its documents, its live signers and
// copies, who signs what, and the field positions. It is taken when an agent proposes the send and compared again when a person
// approves, so any change in between refuses the send. updatedAt is not used: adding a document, placing fields and changing a
// signer's email do not always bump it.
export async function envelopeDraftDigest(ctx: Ctx, envelopeId: string): Promise<string> {
  const envelope = await loadEnvelope(ctx, envelopeId);
  const scoped = getScopedDb(ctx);
  const [documents, recipients, assignments, fields] = await Promise.all([
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId },
      select: { id: true, originalHash: true, visibility: true, sortOrder: true },
    }),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId, removedAt: null },
      select: { id: true, name: true, email: true, type: true, signingOrder: true, signingGroup: true, accessMode: true, requiresAccessCode: true },
    }),
    scoped.esigningRecipientDocument.findMany({
      where: { envelopeId, recipient: { removedAt: null } },
      select: { recipientId: true, documentId: true },
    }),
    scoped.esigningDocumentFieldDefinition.findMany({
      where: { envelopeId, recipient: { removedAt: null } },
      select: { id: true, recipientId: true, documentId: true, type: true, pageNumber: true, xPercent: true, yPercent: true, widthPercent: true, heightPercent: true },
    }),
  ]);
  // Sorted by id, so the order the rows come back in does not change the digest.
  documents.sort((a, b) => a.id.localeCompare(b.id));
  recipients.sort((a, b) => a.id.localeCompare(b.id));
  assignments.sort((a, b) => (a.recipientId + "|" + a.documentId).localeCompare(b.recipientId + "|" + b.documentId));
  fields.sort((a, b) => a.id.localeCompare(b.id));

  const payload = {
    envelope: {
      title: envelope.title,
      message: envelope.message,
      emailSubject: envelope.emailSubject,
      companyId: envelope.companyId,
      deliveryMethod: envelope.deliveryMethod,
      expiresAt: envelope.expiresAt ? envelope.expiresAt.toISOString() : null,
      // Added only when set: a draft without it must keep the digest a pending agent proposal already holds.
      ...(envelope.expiryDays === null ? {} : { expiryDays: envelope.expiryDays }),
      signingOrder: envelope.signingOrder,
      reminderStartDays: envelope.reminderStartDays,
      reminderFrequencyDays: envelope.reminderFrequencyDays,
      expiryWarningDays: envelope.expiryWarningDays,
      reminderMaxCount: envelope.reminderMaxCount,
      notifySignersOnCompletion: envelope.notifySignersOnCompletion,
      copyCcOnCompletion: envelope.copyCcOnCompletion,
      // A constant: keeps the digests that pending agent proposals hold.
      attachCertificate: true,
      saveToSharePoint: envelope.saveToSharePoint,
      completionCopyEmails: [...envelope.completionCopyEmails].sort(),
    },
    documents,
    recipients,
    assignments,
    // Percentages are stored as decimals, so they are written as text to keep the digest exact.
    fields: fields.map((field) => ({ ...field, xPercent: String(field.xPercent), yPercent: String(field.yPercent), widthPercent: String(field.widthPercent), heightPercent: String(field.heightPercent) })),
  };
  return createHash("sha256").update(canonicalJson(payload)).digest("hex");
}
