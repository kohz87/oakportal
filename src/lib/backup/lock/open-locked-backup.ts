import { createDecipheriv } from "node:crypto";
import { deriveFileKey } from "./derive-file-key";
import { HEADER_BYTES, TAG_BYTES } from "./lock-constants";
import { BackupLockError } from "./lock-errors";
import { parseLockHeader } from "./parse-lock-header";

export const WRONG_PASSWORD_MESSAGE = "The password does not open this backup, or the file was changed.";

// Decrypts a locked file with the key-encryption key. A wrong key or any altered byte fails the GCM tag check.
export function openLockedBackup(bytes: Uint8Array, kek: Buffer): Uint8Array {
  const header = parseLockHeader(bytes);
  const all = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength); // a view, not a copy: the file can be large
  const headerBytes = all.subarray(0, HEADER_BYTES);
  const tag = all.subarray(HEADER_BYTES, HEADER_BYTES + TAG_BYTES);
  const body = all.subarray(HEADER_BYTES + TAG_BYTES);
  try {
    const decipher = createDecipheriv("aes-256-gcm", deriveFileKey(kek, header.fileSalt), header.nonce);
    decipher.setAAD(headerBytes);
    decipher.setAuthTag(tag);
    return new Uint8Array(Buffer.concat([decipher.update(body), decipher.final()]));
  } catch {
    throw new BackupLockError(WRONG_PASSWORD_MESSAGE);
  }
}
