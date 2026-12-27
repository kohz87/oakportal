import { createHash } from "node:crypto";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { madeDocumentsOf } from "./made-documents-of";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { placeAnchoredFields } from "./anchors/place-anchored-fields";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { assertInNoOtherDraft } from "./assert-in-no-other-draft";
import { assertNotAlreadyPicked } from "./assert-not-already-picked";
import { ensureGeneratedPdf } from "@/server/generation/ensure-generated-pdf";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { ensurePdfUpload } from "./ensure-pdf-upload";
import { holdDraftEnvelope } from "./hold-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { readPageCount } from "./read-page-count";
import { addEnvelopeDocumentSchema } from "./schemas";
import { resolveGeneratedSource } from "./resolve-generated-source";
import type { ResolvedSource } from "./resolved-source";
import { resolveVaultSource } from "./resolve-vault-source";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Adds one PDF to a draft envelope. Vault and generated documents are referenced; an upload is stored first. The signature blocks of a generated
// document get their boxes for the signers already in the envelope (placedFieldIds).
export async function addEnvelopeDocument(
  ctx: Ctx,
  input: unknown,
): Promise<{ envelopeDocumentId: string; pageCount: number; originalHash: string; placedFieldIds: string[] }> {
  const data = parseOrThrow(addEnvelopeDocumentSchema, input);
  if (!agentActPasses(ctx, "prepare_envelope")) personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);

  const source = data.source;
  let resolved: ResolvedSource;
  let storedFileId: string | null = null;
  let uploaded: { id: string; storageKey: string } | null = null;
  if (source.kind === "VAULT") {
    resolved = await resolveVaultSource(ctx, source.vaultDocumentId);
  } else if (source.kind === "GENERATED") {
    await ensureGeneratedPdf(ctx, source.generatedDocumentId);
    resolved = await resolveGeneratedSource(ctx, source.generatedDocumentId);
  } else {
    await ensurePdfUpload(source.file.bytes);
    if (source.kind === "SHAREPOINT") await assertNotAlreadyPicked(ctx, envelope.id, source.itemId);
    resolved = { fileName: source.file.name, bytes: source.file.bytes, vaultDocumentId: null, generatedDocumentId: null };
  }
  const made = await madeDocumentsOf(getScopedDb(ctx), [resolved]);
  const pageCount = await readPageCount(resolved.bytes);
  const originalHash = createHash("sha256").update(resolved.bytes).digest("hex");

  if (source.kind === "UPLOAD" || source.kind === "SHAREPOINT") {
    const stored = await storeFile(ctx, { name: resolved.fileName, mimeType: "application/pdf", bytes: resolved.bytes });
    uploaded = { id: stored.id, storageKey: stored.storageKey };
    storedFileId = stored.id;
  }

  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      for (const id of made) await lockGeneratedDocument(tx, ctx.workspaceId, id);
      await holdDraftEnvelope(tx, ctx.workspaceId, envelope.id);
      await assertInNoOtherDraft(tx, ctx, made, envelope.id);
      const last = await tx.esigningEnvelopeDocument.aggregate({
        where: { envelopeId: envelope.id },
        _max: { sortOrder: true },
      });
      const row = await tx.esigningEnvelopeDocument.create({
        data: {
          workspaceId: ctx.workspaceId,
          envelopeId: envelope.id,
          sourceKind: source.kind,
          visibility: data.visibility,
          vaultDocumentId: resolved.vaultDocumentId,
          generatedDocumentId: resolved.generatedDocumentId,
          storedFileId,
          sharePointDriveId: source.kind === "SHAREPOINT" ? source.driveId : null,
          sharePointItemId: source.kind === "SHAREPOINT" ? source.itemId : null,
          fileName: resolved.fileName,
          originalFileName: resolved.fileName,
          originalHash,
          pageCount,
          sortOrder: (last._max.sortOrder ?? -1) + 1,
          fileSize: resolved.bytes.byteLength,
          toRead: data.toRead || null,
        },
        select: { id: true },
      });
      await writeAudit(tx, ctx, {
        action: "ESIGNING_DOCUMENT_ADDED",
        resource: "esigning",
        resourceId: envelope.id,
        summary: "Added " + resolved.fileName + " to " + envelope.title,
      });
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: envelope.id,
        action: "CORRECTED",
        metadata: { change: "document_added", envelopeDocumentId: row.id },
      });
      const placedFieldIds = resolved.generatedDocumentId ? await placeAnchoredFields(tx, ctx, envelope.id, { documentId: row.id }) : [];
      return { envelopeDocumentId: row.id, pageCount, originalHash, placedFieldIds };
    });
  } catch (err) {
    if (uploaded) await discardStoredFile(ctx, uploaded);
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("This document is already in the envelope.");
    }
    throw err;
  }
}
