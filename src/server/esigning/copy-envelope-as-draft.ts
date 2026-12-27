import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isRecord } from "@/lib/db/is-record";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { getEsigningCcEmails } from "@/lib/workspace/get-esigning-cc-emails";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { addAlwaysCc } from "./add-always-cc";
import { assertInNoOtherDraft } from "./assert-in-no-other-draft";
import { madeDocumentsOf } from "./made-documents-of";
import { copyEnvelopeSource } from "./copy-envelope-source";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { generateCertificateId } from "./generate-certificate-id";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

const MAX_ATTEMPTS = 3;

// Copies a completed, voided, declined or expired envelope into a new draft for review: its title, company, documents, signers, fields,
// order and delivery settings. Never copied: link tokens, codes, signatures, events, issued files, the old expiry date,
// or the extra completion-copy addresses (no screen shows them, so nobody reviewing the draft could see who would get the PDFs).
// Every source document is read and checked first; if any is missing or changed, nothing is created and the problems are listed.
// Sends nothing. Uploaded and SharePoint files get a new stored file, so removing one from the draft cannot delete the original.
export async function copyEnvelopeAsDraft(ctx: Ctx, input: unknown): Promise<{ envelopeId: string }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  const userId = personUserId(ctx, "create envelopes");
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "esigning", "read");
  const source = await loadEnvelope(ctx, data.envelopeId);
  const now = new Date();
  const status = effectiveEnvelopeStatus(source, now);
  if (status !== "COMPLETED" && status !== "VOIDED" && status !== "DECLINED" && status !== "EXPIRED") {
    throw new ConflictError("Only a completed, voided, declined or expired envelope can be copied.");
  }
  const scoped = getScopedDb(ctx);
  if (source.companyId) {
    const company = await scoped.company.findFirst({ where: { id: source.companyId, deletedAt: null }, select: { id: true } });
    if (!company) throw new ConflictError("The company of this envelope is no longer available, so it was not copied.");
  }
  const documents = await scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId: source.id }, orderBy: { sortOrder: "asc" } });
  const problems: string[] = [];
  const sources: { document: (typeof documents)[number]; bytes: Uint8Array }[] = [];
  for (const document of documents) {
    const result = await copyEnvelopeSource(ctx, document);
    if ("problem" in result) problems.push(result.problem);
    else sources.push({ document, bytes: result.bytes });
  }
  if (problems.length > 0) throw new ConflictError("Not copied. " + problems.join(" "));
  const made = await madeDocumentsOf(scoped, documents);
  const recipients = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: source.id, removedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const keptIds = new Set(recipients.map((recipient) => recipient.id));
  const recipientDocuments = (await scoped.esigningRecipientDocument.findMany({ where: { envelopeId: source.id } })).filter((row) =>
    keptIds.has(row.recipientId),
  );
  const fieldDefinitions = (await scoped.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId: source.id },
    orderBy: { sortOrder: "asc" },
  })).filter((field) => keptIds.has(field.recipientId));
  // Expiry: the same number of days. An old envelope with only a date is copied with the wizard default, which is no expiry.
  const expiryDays = source.expiryDays;

  const alwaysCc = await getEsigningCcEmails(ctx.workspaceId);

  const stored: { id: string; storageKey: string }[] = [];
  const storedFileFor = new Map<string, string>();
  try {
    for (const item of sources) {
      const kind = item.document.sourceKind;
      if (kind !== "UPLOAD" && kind !== "SHAREPOINT") continue;
      const file = await storeFile(ctx, { name: item.document.fileName, mimeType: "application/pdf", bytes: item.bytes });
      stored.push(file);
      storedFileFor.set(item.document.id, file.id);
    }
    // A clash on the certificate id rolls the whole copy back and tries again. The stored files stay until the final failure.
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await scoped.$transaction(
          async (tx) => {
            // The documents before the envelope and in id order, as every transaction takes them; also one that came as its PDF from the vault.
            for (const id of made) await lockGeneratedDocument(tx, ctx.workspaceId, id);
            await assertInNoOtherDraft(tx, made, null);
            const envelope = await tx.esigningEnvelope.create({
              data: {
                workspaceId: ctx.workspaceId,
                companyId: source.companyId,
                createdById: userId,
                title: source.title,
                message: source.message,
                emailSubject: source.emailSubject,
                signingOrder: source.signingOrder,
                deliveryMethod: source.deliveryMethod,
                reminderStartDays: source.reminderStartDays,
                reminderFrequencyDays: source.reminderFrequencyDays,
                // No expiry, so nothing to remind before.
                expiryWarningDays: expiryDays === null ? null : source.expiryWarningDays,
                reminderMaxCount: source.reminderMaxCount,
                notifySignersOnCompletion: source.notifySignersOnCompletion,
                copyCcOnCompletion: source.copyCcOnCompletion,
                saveToSharePoint: source.saveToSharePoint,
                status: "DRAFT",
                ...(isRecord(source.metadata) && source.metadata.peopleBy === "record" ? { metadata: { peopleBy: "record" } } : {}),
                certificateId: generateCertificateId(),
                expiryDays,
              },
              select: { id: true },
            });
            const documentFor = new Map<string, string>();
            for (const item of sources) {
              const row = item.document;
              const created = await tx.esigningEnvelopeDocument.create({
                data: {
                  workspaceId: ctx.workspaceId,
                  envelopeId: envelope.id,
                  sourceKind: row.sourceKind,
                  visibility: row.visibility,
                  vaultDocumentId: row.vaultDocumentId,
                  generatedDocumentId: row.generatedDocumentId,
                  storedFileId: storedFileFor.get(row.id) ?? null,
                  sharePointDriveId: row.sharePointDriveId,
                  sharePointItemId: row.sharePointItemId,
                  fileName: row.fileName,
                  originalFileName: row.originalFileName,
                  originalHash: row.originalHash,
                  pageCount: row.pageCount,
                  sortOrder: row.sortOrder,
                  fileSize: row.fileSize,
                  toRead: row.toRead,
                },
                select: { id: true },
              });
              documentFor.set(row.id, created.id);
            }
            const recipientFor = new Map<string, string>();
            for (const row of recipients) {
              const created = await tx.esigningEnvelopeRecipient.create({
                data: {
                  workspaceId: ctx.workspaceId,
                  envelopeId: envelope.id,
                  type: row.type,
                  name: row.name,
                  email: row.email,
                  role: row.role,
                  address: row.address,
                  contactId: row.contactId,
                  officerId: row.officerId,
                  requiresAccessCode: row.requiresAccessCode,
                  signingOrder: row.signingOrder,
                  signingGroup: row.signingGroup,
                  accessMode: row.accessMode,
                  colorTag: row.colorTag,
                },
                select: { id: true },
              });
              recipientFor.set(row.id, created.id);
            }
            await addAlwaysCc(tx, ctx, envelope.id, alwaysCc);
            for (const row of recipientDocuments) {
              await tx.esigningRecipientDocument.create({
                data: {
                  workspaceId: ctx.workspaceId,
                  envelopeId: envelope.id,
                  recipientId: recipientFor.get(row.recipientId)!,
                  documentId: documentFor.get(row.documentId)!,
                },
              });
            }
            for (const field of fieldDefinitions) {
              await tx.esigningDocumentFieldDefinition.create({
                data: {
                  workspaceId: ctx.workspaceId,
                  envelopeId: envelope.id,
                  documentId: documentFor.get(field.documentId)!,
                  recipientId: recipientFor.get(field.recipientId)!,
                  type: field.type,
                  pageNumber: field.pageNumber,
                  xPercent: field.xPercent,
                  yPercent: field.yPercent,
                  widthPercent: field.widthPercent,
                  heightPercent: field.heightPercent,
                  required: field.required,
                  label: field.label,
                  placeholder: field.placeholder,
                  sortOrder: field.sortOrder,
                  anchorKey: field.anchorKey,
                },
              });
            }
            await writeAudit(tx, ctx, {
              action: "ESIGNING_ENVELOPE_COPIED",
              resource: "esigning",
              resourceId: envelope.id,
              summary: "Copied " + source.title + " as a new draft",
              after: { fromEnvelopeId: source.id },
            });
            await writeEnvelopeEvent(tx, ctx, {
              envelopeId: envelope.id,
              action: "CREATED",
              metadata: { change: "copied", fromEnvelopeId: source.id },
            });
            return { envelopeId: envelope.id };
          },
          { timeout: 30_000, maxWait: 10_000 },
        );
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code === "P2002" && attempt < MAX_ATTEMPTS) continue;
        throw err;
      }
    }
  } catch (err) {
    for (const file of stored) await discardStoredFile(ctx, file).catch(() => undefined);
    throw err;
  }
}
