import { readdir } from "node:fs/promises";
import { resolve } from "node:path";

// Adds the keys of every file under root/dir (recursively) to out. A folder that does not exist has none.
export async function purgeListFolderFiles(root: string, dir: string, out: string[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(resolve(root, dir), { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) await purgeListFolderFiles(root, rel, out);
    else if (entry.isFile()) out.push(rel);
  }
}
