import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes a StoredFile row and its bytes after the document rows could not be saved. When the row cannot be deleted (something still
// points at it, such as a kept version of a document) the bytes stay too, so no row is left naming a file that is gone.
export async function discardStoredFile(ctx: Ctx, file: { id: string; storageKey: string }): Promise<void> {
  const gone = await getScopedDb(ctx).storedFile.deleteMany({ where: { id: file.id } }).then(() => true, () => false);
  if (!gone) return;
  await getStorageProvider().remove(file.storageKey).catch(() => undefined);
}
