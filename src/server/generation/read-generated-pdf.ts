import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLiveDocument } from "./load-live-document";
import { documentRefSchema } from "./schemas";

// The PDF of a generated document, for the preview and the download route.
export async function readGeneratedPdf(ctx: Ctx, input: unknown): Promise<{ name: string; bytes: Uint8Array }> {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  if (!doc.pdfFileId) throw new NotFoundError("This document has no PDF yet.");
  const { file, bytes } = await readStoredFile(ctx, doc.pdfFileId);
  return { name: file.name, bytes };
}

