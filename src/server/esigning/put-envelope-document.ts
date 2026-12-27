import { createHash } from "node:crypto";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { placeAnchoredFields } from "./anchors/place-anchored-fields";
import type { ResolvedSource } from "./resolved-source";
import { writeEnvelopeEvent } from "./write-envelope-event";

export type EnvelopeDocumentToPut = {
  sourceKind: "VAULT" | "GENERATED" | "UPLOAD" | "SHAREPOINT";
  visibility: "EVERYONE" | "SIGNERS_ONLY";
  resolved: ResolvedSource;
  pageCount: number;
  storedFileId?: string | null;
  sharePointDriveId?: string | null;
  sharePointItemId?: string | null;
  toRead?: boolean | null;
};

// Writes a document that was read and checked into a draft envelope, with the boxes of its signature blocks. The caller holds the locks: the made documents first, then the envelope.
export async function putEnvelopeDocument(tx: ScopedTx, ctx: Ctx, envelope: { id: string; title: string }, { resolved, toRead, ...rest }: EnvelopeDocumentToPut) {
  const originalHash = createHash("sha256").update(resolved.bytes).digest("hex");
  const last = await tx.esigningEnvelopeDocument.aggregate({ where: { envelopeId: envelope.id }, _max: { sortOrder: true } });
  const { id } = await tx.esigningEnvelopeDocument.create({
    data: {
      ...rest,
      workspaceId: ctx.workspaceId,
      envelopeId: envelope.id,
      vaultDocumentId: resolved.vaultDocumentId,
      generatedDocumentId: resolved.generatedDocumentId,
      fileName: resolved.fileName,
      originalFileName: resolved.fileName,
      originalHash,
      sortOrder: (last._max.sortOrder ?? -1) + 1,
      fileSize: resolved.bytes.byteLength,
      toRead: toRead || null,
    },
    select: { id: true },
  });
  await writeAudit(tx, ctx, { action: "ESIGNING_DOCUMENT_ADDED", resource: "esigning", resourceId: envelope.id, summary: "Added " + resolved.fileName + " to " + envelope.title });
  await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "CORRECTED", metadata: { change: "document_added", envelopeDocumentId: id } });
  const placedFieldIds = resolved.generatedDocumentId ? await placeAnchoredFields(tx, ctx, envelope.id, { documentId: id }) : [];
  return { envelopeDocumentId: id, pageCount: rest.pageCount, originalHash, placedFieldIds };
}
