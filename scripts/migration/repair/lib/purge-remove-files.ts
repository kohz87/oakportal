import { rm } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// After the database commit: removes the files, then the workspace's folder (now only empty folders). Returns how many
// files were removed. A file that cannot be removed throws: the rows are already gone, and running the tool again for a
// workspace that no longer exists is refused, so the message tells the operator to delete the folder by hand.
export async function purgeRemoveFiles(workspaceId: string, keys: string[]): Promise<number> {
  const provider = getStorageProvider();
  let removed = 0;
  for (const key of keys) {
    await provider.remove(key);
    removed += 1;
  }
  const root = resolve(process.env.STORAGE_PATH || "./storage");
  const folder = resolve(root, workspaceId);
  if (/^[A-Za-z0-9_-]{6,}$/.test(workspaceId) && folder.startsWith(root + sep)) await rm(folder, { recursive: true, force: true });
  return removed;
}
