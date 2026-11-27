import { resolve, sep } from "node:path";
import { purgeListFolderFiles } from "./purge-list-folder-files";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// The files on this machine that belong to the workspace: every local StoredFile key, plus anything else under the
// workspace's own folder (STORAGE_PATH/<workspaceId>, the layout buildStorageKey uses), such as a file stored just before a
// failed row. Only keys that exist are returned. Same path rules as the app: its storage provider checks each key.
export async function findPurgeFileKeys(workspaceId: string, storedKeys: string[]): Promise<string[]> {
  const root = resolve(process.env.STORAGE_PATH || "./storage");
  const wanted = new Set(storedKeys);
  const folder = resolve(root, workspaceId);
  if (/^[A-Za-z0-9_-]{6,}$/.test(workspaceId) && folder.startsWith(root + sep)) {
    const found: string[] = [];
    await purgeListFolderFiles(root, workspaceId, found);
    for (const key of found) wanted.add(key);
  }
  const provider = getStorageProvider();
  const existing: string[] = [];
  for (const key of [...wanted].sort()) {
    try {
      if (await provider.exists(key)) existing.push(key);
    } catch {
      // An unsafe key is never touched.
    }
  }
  return existing;
}
