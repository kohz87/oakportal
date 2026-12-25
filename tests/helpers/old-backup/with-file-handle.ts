import { mkdtemp, open, rm, writeFile, type FileHandle } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Runs fn with an open file that holds these bytes, then closes and removes it.
export async function withFileHandle<T>(bytes: Uint8Array, fn: (handle: FileHandle) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "oakportal-handle-"));
  const path = join(dir, "file");
  await writeFile(path, bytes);
  const handle = await open(path, "r");
  try {
    return await fn(handle);
  } finally {
    await handle.close();
    await rm(dir, { recursive: true, force: true });
  }
}
