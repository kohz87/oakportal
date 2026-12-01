import { assertSafeKey } from "@/lib/storage/assert-safe-key";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { BackupRow } from "./restore-types";

// Before the database changes: writes the backup's stored files that are not on disk yet, each at the key its StoredFile row
// names (a file the backup lists as missing is skipped). Files already there are left alone (keys carry the file id, so the same key is the same file). Nothing is removed here.
// Returns the keys it wrote, so a failed restore can take them away again. Every key must sit inside this workspace's folder.
export async function stageRestoreFiles(
  workspaceId: string,
  stored: readonly BackupRow[],
  files: Map<string, Uint8Array>,
  missing: ReadonlySet<string> = new Set(),
): Promise<string[]> {
  const provider = getStorageProvider();
  const put: string[] = [];
  try {
    for (const row of stored) {
      const key = row.storageKey;
      const bytes = typeof row.id === "string" ? files.get(row.id) : undefined;
      const isMissing = !bytes && typeof row.id === "string" && missing.has(row.id);
      if (typeof key !== "string" || !key.startsWith(workspaceId + "/") || (!bytes && !isMissing)) {
        throw new Error("A stored file in this backup cannot be placed, so it is not restored.");
      }
      assertSafeKey(key);
      // A file the backup lists as missing on disk stays missing: only its row comes back.
      if (!bytes || (await provider.exists(key))) continue;
      if (await provider.putNew(key, bytes)) put.push(key);
    }
  } catch (err) {
    for (const key of put) await provider.remove(key).catch(() => undefined);
    throw err;
  }
  return put;
}
