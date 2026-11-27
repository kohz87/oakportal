import { open } from "node:fs/promises";
import { BackupImportError } from "./backup-import-error";
import { HEADER_BYTES, TAG_BYTES } from "./constants";
import { parseArchiveHeader, type ArchiveHeader } from "./parse-archive-header";
import { readExactly } from "./read-exactly";

export interface ArchiveFrame {
  header: ArchiveHeader;
  tag: Buffer;
  /** First ciphertext byte. */
  cipherStart: number;
  /** One past the last ciphertext byte. */
  cipherEnd: number;
}

// Reads the header and the trailing GCM tag only. Nothing is decrypted here.
export async function readArchiveFrame(filePath: string): Promise<ArchiveFrame> {
  const handle = await open(filePath, "r");
  try {
    const { size } = await handle.stat();
    if (size < HEADER_BYTES + TAG_BYTES + 1) throw new BackupImportError("This is not an Oakcloud backup file");
    const headerBytes = Buffer.alloc(HEADER_BYTES);
    const tag = Buffer.alloc(TAG_BYTES);
    await readExactly(handle, headerBytes, 0);
    await readExactly(handle, tag, size - TAG_BYTES);
    return { header: parseArchiveHeader(headerBytes), tag, cipherStart: HEADER_BYTES, cipherEnd: size - TAG_BYTES };
  } finally {
    await handle.close();
  }
}
