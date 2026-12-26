// The Word file of a Word document, for the in-app editor to open. It is read only: no download is audited and nothing is written.
import { noneIfMissing } from "@/lib/storage/none-if-missing";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { isImportedWordDocument } from "./is-imported-word-document";
import { isWordDocument } from "./is-word-document";
import { loadLiveDocument } from "./load-live-document";
import { readImportedWordFile } from "./read-imported-word-file";
import { documentRefSchema } from "./schemas";

const MISSING = "The Word file for this document is missing. An administrator can restore Word files in Setup › Backup.";

// An unedited imported document's recorded Word file; otherwise the Word file stored with the document.
export async function readEditorDocx(ctx: Ctx, input: unknown): Promise<Uint8Array> {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  if (!isWordDocument(doc)) throw new NotFoundError("This document is not a Word document.");
  // Only the editor reads this, and only drafts are edited. A finalised one is fetched by the download, which is audited.
  if (doc.status !== "DRAFT") throw new ConflictError("Only a draft can be opened in the editor.");
  // Only while it is still the imported file: after an edit in the app the saved Word file is the document.
  if (isImportedWordDocument(doc)) {
    const imported = await readImportedWordFile(doc);
    if (!imported) throw new NotFoundError(MISSING);
    return imported;
  }
  if (!doc.docxFileId) throw new NotFoundError(MISSING);
  const stored = await readStoredFile(ctx, doc.docxFileId).catch(noneIfMissing);
  if (!stored) throw new NotFoundError(MISSING);
  return stored.bytes;
}
