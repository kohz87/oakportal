import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { missingNoticeProblem } from "@/server/generation/missing-notice-problem";
import { readStoredFile } from "@/lib/storage/read-file";
import { letterScopeProblem } from "@/server/generation/agreement/letter-scope-problem";
import { assertSignersStand } from "@/server/generation/signing/assert-signers-stand";
import type { ResolvedSource } from "./resolved-source";

// Reads the PDF of a live, finalised generated document, after the generation read permission. A draft can be
// re-rendered, so its file could change after signing starts. One whose text says a section is missing is refused, and so is a letter whose scope of work is not what was agreed, or one of whose own signers has left the company.
export async function resolveGeneratedSource(ctx: Ctx, generatedDocumentId: string): Promise<ResolvedSource> {
  await requirePermission(ctx, "generation", "read");
  const document = await getScopedDb(ctx).generatedDocument.findFirst({
    where: { id: generatedDocumentId, deletedAt: null },
    select: { id: true, title: true, pdfFileId: true, status: true, content: true, contentJson: true, liveState: true, metadata: true, docxFileId: true, companyId: true },
  });
  if (!document) throw new NotFoundError("Generated document not found.");
  if (document.status !== "FINALIZED") throw new ConflictError("Finalise this document before sending it for signing.");
  const missing = await missingNoticeProblem(getScopedDb(ctx), document);
  if (missing) throw new ConflictError(missing);
  if (!document.pdfFileId) throw new NotFoundError("This document has no PDF yet. Create its PDF first.");
  const scope = await letterScopeProblem(ctx, document);
  if (scope) throw new ConflictError(scope);
  await assertSignersStand(ctx, document);
  const { bytes } = await readStoredFile(ctx, document.pdfFileId);
  return { fileName: document.title + ".pdf", bytes, vaultDocumentId: null, generatedDocumentId: document.id };
}
