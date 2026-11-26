import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import type { ResolvedSource } from "./resolved-source";

// Reads the PDF of a live generated document, after the generation read permission.
export async function resolveGeneratedSource(ctx: Ctx, generatedDocumentId: string): Promise<ResolvedSource> {
  await requirePermission(ctx, "generation", "read");
  const document = await getScopedDb(ctx).generatedDocument.findFirst({
    where: { id: generatedDocumentId, deletedAt: null },
    select: { id: true, title: true, pdfFileId: true },
  });
  if (!document) throw new NotFoundError("Generated document not found.");
  if (!document.pdfFileId) throw new NotFoundError("This document has no PDF yet. Create its PDF first.");
  const { bytes } = await readStoredFile(ctx, document.pdfFileId);
  return { fileName: document.title + ".pdf", bytes, vaultDocumentId: null, generatedDocumentId: document.id };
}
