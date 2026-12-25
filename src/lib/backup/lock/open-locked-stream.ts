import { createDecipheriv } from "node:crypto";
import type { FileHandle } from "node:fs/promises";
import { readHandle } from "../../storage/read-handle";
import { deriveFileKey } from "./derive-file-key";
import { HEADER_BYTES, TAG_BYTES } from "./lock-constants";
import { BackupLockError } from "./lock-errors";
import { parseLockHeader } from "./parse-lock-header";
import { readLockStart } from "./read-lock-start";

export const WRONG_PASSWORD_MESSAGE = "The password does not open this backup, or the file was changed.";

// Decrypts a locked file with the key-encryption key, in pieces. A wrong key or any altered byte fails the GCM tag check, which comes
// AFTER the last piece: nothing read here may be acted on until the whole stream has ended without an error.
export async function* openLockedStream(handle: FileHandle, kek: Buffer): AsyncGenerator<Uint8Array, void, void> {
  const start = await readLockStart(handle);
  const header = parseLockHeader(start);
  const decipher = createDecipheriv("aes-256-gcm", deriveFileKey(kek, header.fileSalt), header.nonce);
  decipher.setAAD(start.subarray(0, HEADER_BYTES));
  decipher.setAuthTag(start.subarray(HEADER_BYTES, HEADER_BYTES + TAG_BYTES));
  for await (const chunk of readHandle(handle, HEADER_BYTES + TAG_BYTES)) yield decipher.update(chunk);
  try {
    decipher.final();
  } catch {
    throw new BackupLockError(WRONG_PASSWORD_MESSAGE);
  }
}
