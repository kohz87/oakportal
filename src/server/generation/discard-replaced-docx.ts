import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes a Word file or PDF a document no longer links to, unless a kept version of a document names it. Call it after the transaction
// committed. The bytes go only when the StoredFile row could be deleted; any failure leaves the file and is ignored.
export async function discardReplacedDocx(ctx: Ctx, fileId: string | null): Promise<void> {
  if (!fileId) return;
  try {
    const db = getScopedDb(ctx);
    if ((await db.generatedDocumentVersion.count({ where: { OR: [{ docxFileId: fileId }, { pdfFileId: fileId }] } })) > 0) return;
    const file = await db.storedFile.findFirst({ where: { id: fileId }, select: { id: true, storageKey: true } });
    if (!file) return;
    const removed = await db.storedFile.deleteMany({ where: { id: file.id } });
    if (removed.count === 1) await getStorageProvider().remove(file.storageKey);
  } catch {
    // A leftover file is harmless; the next edit does not depend on it.
  }
}
