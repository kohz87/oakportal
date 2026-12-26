import { noneIfMissing } from "@/lib/storage/none-if-missing";
import type { GeneratedDocument, GeneratedDocumentVersion } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { readStoredFile } from "@/lib/storage/read-file";
import { isImportedWordDocument } from "../is-imported-word-document";
import { readImportedWordFile } from "../read-imported-word-file";

// The Word file a version of a Word document had: the one it names, or the file the document was imported with. Null when it is gone or is
// not the file that was recorded. A read the disk refuses stops.
export async function readVersionWordFile(ctx: Ctx, doc: GeneratedDocument, version: GeneratedDocumentVersion): Promise<Uint8Array | null> {
  if (isImportedWordDocument({ ...doc, contentJson: version.contentJson })) return readImportedWordFile(doc);
  if (version.docxFileId === null) return null;
  return readStoredFile(ctx, version.docxFileId).then(({ bytes }) => bytes, noneIfMissing);
}
