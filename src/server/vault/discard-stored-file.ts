import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes a StoredFile row and its bytes after the document rows could not be saved.
export async function discardStoredFile(ctx: Ctx, file: { id: string; storageKey: string }): Promise<void> {
  await getScopedDb(ctx).storedFile.deleteMany({ where: { id: file.id } }).catch(() => undefined);
  await getStorageProvider().remove(file.storageKey).catch(() => undefined);
}
