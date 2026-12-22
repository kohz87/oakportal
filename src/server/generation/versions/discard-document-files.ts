import type { Ctx } from "@/lib/ctx/types";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { discardReplacedDocx } from "../discard-replaced-docx";
import type { DocumentFiles } from "./list-document-files";

// Removes the files of a document that was just removed for good. Call it after the transaction committed. A file something else still
// uses stays, and one that cannot be removed is left behind.
export async function discardDocumentFiles(ctx: Ctx, files: DocumentFiles): Promise<void> {
  for (const id of files.fileIds) await discardReplacedDocx(ctx, id);
  for (const key of files.assetKeys) await getStorageProvider().remove(key).catch(() => undefined);
}
