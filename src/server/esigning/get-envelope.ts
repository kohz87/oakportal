import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { envelopeOnlySchema } from "./schemas";
import { ACCESS_CODE_MAX_ATTEMPTS } from "./public/access-code";
import { sourceIdFor } from "./source-id-for";
import { signingAccess } from "./signing-access";
import { eventChange } from "./event-change";
import { eventMailOutcome } from "./event-mail-outcome";
import { nextReminderAt } from "./next-reminder-at";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { loadEnvelopeSender } from "./mail/load-envelope-sender";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { readableEnvelopeTitle } from "@/lib/labels/readable-envelope-title";

// Full view of one envelope for the envelope page and for the wizard to resume a draft. Removed signers are left out. Link tokens, hashes and ciphertexts never leave this function:
// a recipient only says whether a link is available.
export async function getEnvelope(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({
    where: { id: data.envelopeId, deletedAt: null },
  });
  if (!envelope) throw new NotFoundError("Envelope not found.");
  const company = envelope.companyId
    ? await scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true } })
    : null;
  const [documents, recipients, recipientDocuments, fields, events, artifacts] = await Promise.all([
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: {
        id: true, fileName: true, pageCount: true, sortOrder: true, visibility: true, sourceKind: true, fileSize: true, originalHash: true, toRead: true,
        vaultDocumentId: true, generatedDocumentId: true, storedFileId: true, sharePointItemId: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, removedAt: null },
      select: {
        id: true, name: true, email: true, address: true, contactId: true, officerId: true, role: true, type: true, signingOrder: true, signingGroup: true,
        status: true, requiresAccessCode: true, accessCodeAttempts: true, accessMode: true, colorTag: true, accessTokenEncrypted: true, sessionVersion: true,
        viewedAt: true, signedAt: true, signatureId: true, declinedAt: true, declineReason: true, lastReminderAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    scoped.esigningRecipientDocument.findMany({
      where: { envelopeId: envelope.id, recipient: { removedAt: null } },
      select: { recipientId: true, documentId: true },
    }),
    scoped.esigningDocumentFieldDefinition.findMany({
      where: { envelopeId: envelope.id, recipient: { removedAt: null } },
      select: {
        id: true, documentId: true, recipientId: true, type: true, pageNumber: true, xPercent: true, yPercent: true,
        widthPercent: true, heightPercent: true, required: true, label: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningEnvelopeEvent.findMany({
      where: { envelopeId: envelope.id },
      select: { action: true, createdAt: true, recipientId: true, actorUserId: true, metadata: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.esigningIssuedArtifact.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, kind: true, version: true, byteSize: true, sha256: true, createdAt: true, documentId: true, storedFileId: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const sent = events.find((event) => event.action === "SENT");
  // Who is mailed as the sender; null when gone or without an address. Never part of what an agent sees.
  const member = await loadEnvelopeSender(ctx, envelope).then(
    (found) => found.member,
    (err: unknown) => {
      logUnexpectedError("esigning envelope sender", err);
      return null;
    },
  );
  // The names the issued files were stored under; none for an imported or deleted stored file.
  const storedFiles = artifacts.length
    ? await scoped.storedFile.findMany({ where: { id: { in: artifacts.map((artifact) => artifact.storedFileId) } }, select: { id: true, name: true } })
    : [];
  const fileNames = new Map(storedFiles.map((file) => [file.id, file.name]));
  return {
    id: envelope.id,
    // The stored title (what signers see), and the title staff screens show: a code or placeholder title reads as its first document, with ID numbers masked.
    title: envelope.title,
    displayTitle: readableEnvelopeTitle({ title: envelope.title, documentNames: documents.map((doc) => doc.fileName), companyName: company?.name ?? null, createdAt: envelope.createdAt }),
    // The status staff see: an overdue sent envelope reads EXPIRED even before the expiry job moves it.
    status: effectiveEnvelopeStatus(envelope, new Date()),
    message: envelope.message,
    emailSubject: envelope.emailSubject,
    companyId: envelope.companyId,
    companyName: company?.name ?? null,
    certificateId: envelope.certificateId,
    signingOrder: envelope.signingOrder,
    deliveryMethod: envelope.deliveryMethod,
    expiryDays: envelope.expiryDays,
    expiresAt: envelope.expiresAt,
    expiryWarningDays: envelope.expiryWarningDays,
    reminderFrequencyDays: envelope.reminderFrequencyDays,
    reminderMaxCount: envelope.reminderMaxCount,
    notifySignersOnCompletion: envelope.notifySignersOnCompletion,
    copyCcOnCompletion: envelope.copyCcOnCompletion,
    saveToSharePoint: envelope.saveToSharePoint,
    voidedAt: envelope.voidedAt,
    voidReason: envelope.voidReason,
    completedAt: envelope.completedAt,
    pdfGenerationStatus: envelope.pdfGenerationStatus,
    pdfGenerationAttempts: envelope.pdfGenerationAttempts,
    pdfGenerationClaimedAt: envelope.pdfGenerationClaimedAt,
    // For completionFailureReason only: it can hold paths and codes, so it never goes on screen as it is.
    pdfGenerationError: envelope.pdfGenerationError,
    currentArtifactVersion: envelope.currentArtifactVersion,
    completionCopyEmails: envelope.completionCopyEmails,
    sender: member && member.email.trim() ? { name: member.name.trim(), email: member.email } : null,
    createdAt: envelope.createdAt,
    sentAt: sent?.createdAt ?? null,
    documents: documents.map(({ vaultDocumentId, generatedDocumentId, storedFileId, sharePointItemId, ...doc }) => ({
      ...doc,
      sourceId: sourceIdFor({ sourceKind: doc.sourceKind, vaultDocumentId, generatedDocumentId, storedFileId, sharePointItemId }),
    })),
    recipients: recipients.map(({ accessTokenEncrypted, accessCodeAttempts, lastReminderAt, ...recipient }) => ({
      ...recipient,
      // When this signer can next be sent a reminder or resend; null means now.
      nextReminderAt: nextReminderAt(lastReminderAt, new Date()),
      // When this signer was last emailed: staff only, never part of what an agent reads.
      ...(ctx.actor === "person" ? { lastReminderAt } : {}),
      accessCodeLocked: recipient.requiresAccessCode && accessCodeAttempts >= ACCESS_CODE_MAX_ATTEMPTS,
      linkAvailable: accessTokenEncrypted !== null,
      documentIds: recipientDocuments.filter((row) => row.recipientId === recipient.id).map((row) => row.documentId),
    })),
    fields,
    events: events.map((event) => ({ action: event.action, createdAt: event.createdAt, recipientId: event.recipientId, actorUserId: event.actorUserId, change: eventChange(event.metadata), ...eventMailOutcome(event.metadata), ...signingAccess(event.metadata) })),
    artifacts: artifacts.map(({ storedFileId, ...artifact }) => ({ ...artifact, fileName: fileNames.get(storedFileId) ?? null })),
  };
}

export type EnvelopeView = Awaited<ReturnType<typeof getEnvelope>>;
