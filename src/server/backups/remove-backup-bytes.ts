import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { logger } from "@/lib/log/logger";

// Removes a stored backup file's bytes after its row is gone. A failure is logged; the row is already deleted.
export async function removeBackupBytes(storageKey: string): Promise<void> {
  const provider = getStorageProvider();
  await provider.remove(storageKey).catch((err: unknown) => {
    logger.warn("Backup bytes could not be removed", { reason: err instanceof Error ? err.message : "unknown" });
  });
}
