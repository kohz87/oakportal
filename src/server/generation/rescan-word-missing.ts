import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { findStillUnfilledTags } from "@/lib/templates/oak-doc/find-still-unfilled-tags";

// The fields still unfilled in an edited Word file, out of those the document's latest generation record lists as missing. Null when there is
// nothing to update: nothing was listed, or the earlier Word file cannot be read to compare against.
export async function rescanWordMissing(
  ctx: Ctx,
  doc: { id: string; docxFileId: string | null },
  edited: Uint8Array,
): Promise<{ missing: string[]; placeholderText: Record<string, string[]> } | null> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: doc.id },
    orderBy: { createdAt: "desc" },
    select: { validationDiagnostics: true },
  });
  const diagnostics = item?.validationDiagnostics as { missing?: unknown; placeholderText?: Record<string, string[]> } | null | undefined;
  const listed = diagnostics?.missing;
  if (!doc.docxFileId || !Array.isArray(listed) || listed.length === 0) return null;
  const earlier = await readStoredFile(ctx, doc.docxFileId).catch(() => null);
  if (!earlier) return null;
  const tags = listed.filter((tag): tag is string => typeof tag === "string");
  return findStillUnfilledTags(earlier.bytes, edited, tags, diagnostics?.placeholderText);
}
