import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { logger } from "@/lib/log/logger";

// Removes stored files by key. A file that cannot be removed is logged and left; it only wastes space. Returns how many went.
export async function removeStoredFiles(keys: readonly string[]): Promise<number> {
  const provider = getStorageProvider();
  let removed = 0;
  for (const key of keys) {
    try {
      await provider.remove(key);
      removed += 1;
    } catch (err) {
      logger.warn("Restore could not remove an old stored file", { key, reason: err instanceof Error ? err.message : "unknown" });
    }
  }
  return removed;
}
