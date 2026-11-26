import { HEADER_BYTES, LOCK_FORMAT_VERSION, KDF_SCRYPT, LOCK_MAGIC, NONCE_BYTES, SALT_BYTES, SCRYPT_DEFAULT } from "./lock-constants";
import { BackupLockError } from "./lock-errors";
import type { LockKdf } from "./lock-header-schema";

export type LockHeaderInput = { lockSalt: Buffer; fileSalt: Buffer; nonce: Buffer; kdf?: LockKdf };

// Writes the fixed-size header that opens every locked backup file.
export function buildLockHeader(input: LockHeaderInput): Buffer {
  if (input.lockSalt.length !== SALT_BYTES || input.fileSalt.length !== SALT_BYTES) {
    throw new BackupLockError("Salts must be 16 bytes.");
  }
  if (input.nonce.length !== NONCE_BYTES) throw new BackupLockError("The nonce must be 12 bytes.");
  const kdf = input.kdf ?? SCRYPT_DEFAULT;
  const out = Buffer.alloc(HEADER_BYTES);
  out.write(LOCK_MAGIC, 0, "ascii");
  out[8] = LOCK_FORMAT_VERSION;
  out[9] = KDF_SCRYPT;
  out[10] = kdf.logN;
  out[11] = kdf.r;
  out[12] = kdf.p;
  input.lockSalt.copy(out, 13);
  input.fileSalt.copy(out, 13 + SALT_BYTES);
  input.nonce.copy(out, 13 + 2 * SALT_BYTES);
  return out;
}
