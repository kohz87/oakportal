import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { letterScopeProblem } from "@/server/generation/agreement/letter-scope-problem";
import type { ResolvedSource } from "./resolved-source";

// Reads the PDF of a live, finalised generated document, after the generation read permission. A draft can be
// re-rendered, so its file could change after signing starts. A letter whose scope of work is not what was agreed is refused too.
export async function resolveGeneratedSource(ctx: Ctx, generatedDocumentId: string): Promise<ResolvedSource> {
  await requirePermission(ctx, "generation", "read");
  const document = await getScopedDb(ctx).generatedDocument.findFirst({
    where: { id: generatedDocumentId, deletedAt: null },
    select: { id: true, title: true, pdfFileId: true, status: true, content: true, contentJson: true, liveState: true, metadata: true },
  });
  if (!document) throw new NotFoundError("Generated document not found.");
  if (document.status !== "FINALIZED") throw new ConflictError("Finalise this document before sending it for signing.");
  if (!document.pdfFileId) throw new NotFoundError("This document has no PDF yet. Create its PDF first.");
  const scope = await letterScopeProblem(ctx, document);
  if (scope) throw new ConflictError(scope);
  const { bytes } = await readStoredFile(ctx, document.pdfFileId);
  return { fileName: document.title + ".pdf", bytes, vaultDocumentId: null, generatedDocumentId: document.id };
}
