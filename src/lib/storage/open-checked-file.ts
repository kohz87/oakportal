import type { FileHandle } from "node:fs/promises";
import { getStorageProvider } from "./get-storage-provider";
import { hashChunks } from "./hash-chunks";
import { readHandle } from "./read-handle";
import { StoredFileDamagedError } from "./stored-file-damaged-error";

export interface CheckedFile {
  handle: FileHandle;
  sizeBytes: number;
}

// Opens a file in storage and checks it against its record's checksum without holding it in memory. The open handle is returned, so
// what is read next is what was checked, even if the file is removed meanwhile. The caller closes it. Changed bytes throw
// StoredFileDamagedError; a missing file keeps its ENOENT, and a disk or rights error its own code.
export async function openCheckedFile(storageKey: string, sha256: string): Promise<CheckedFile> {
  const handle = await getStorageProvider().openRead(storageKey);
  try {
    const found = await hashChunks(readHandle(handle));
    if (found.sha256 !== sha256) throw new StoredFileDamagedError();
    return { handle, sizeBytes: found.sizeBytes };
  } catch (err) {
    await handle.close().catch(() => undefined);
    throw err;
  }
}
