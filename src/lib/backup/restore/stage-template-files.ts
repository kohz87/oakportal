import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Before the database changes: puts the backup's Word template files back where their records point, when nothing is there yet.
// A file already there is left alone (exclusive create). Returns the keys it wrote, so a failed restore can take them away again.
export async function stageTemplateFiles(files: ReadonlyMap<string, Uint8Array>): Promise<string[]> {
  const provider = getStorageProvider();
  const put: string[] = [];
  try {
    for (const [key, bytes] of files) {
      if (await provider.putNew(key, bytes)) put.push(key);
    }
  } catch (err) {
    for (const key of put) await provider.remove(key).catch(() => undefined);
    throw err;
  }
  return put;
}
