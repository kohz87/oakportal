import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { holdDraftEnvelope } from "./hold-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { removeEnvelopeDocumentSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Takes a document out of a draft. Its assignments and fields go with it (cascade).
export async function removeEnvelopeDocument(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(removeEnvelopeDocumentSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const document = await scoped.esigningEnvelopeDocument.findFirst({
    where: { id: data.envelopeDocumentId, envelopeId: envelope.id },
    select: { id: true, fileName: true, storedFileId: true },
  });
  if (!document) throw new NotFoundError("Document not found in this envelope.");
  const uploaded = document.storedFileId
    ? await scoped.storedFile.findFirst({ where: { id: document.storedFileId }, select: { id: true, storageKey: true } })
    : null;
  await scoped.$transaction(async (tx) => {
    // The document's row goes after the envelope is held: a send may be reading the list.
    await holdDraftEnvelope(tx, ctx.workspaceId, envelope.id);
    await tx.esigningEnvelopeDocument.delete({ where: { id: document.id } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DOCUMENT_REMOVED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Removed " + document.fileName + " from " + envelope.title,
    });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId: envelope.id,
      action: "CORRECTED",
      metadata: { change: "document_removed", envelopeDocumentId: document.id },
    });
  });
  if (uploaded) await discardStoredFile(ctx, uploaded);
  return { ok: true };
}
