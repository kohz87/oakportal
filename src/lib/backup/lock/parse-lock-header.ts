import { HEADER_BYTES, LOCK_MAGIC, MAGIC_BYTES, NONCE_BYTES, SALT_BYTES, TAG_BYTES } from "./lock-constants";
import { BackupLockError } from "./lock-errors";
import { lockHeaderFieldsSchema, type LockHeader } from "./lock-header-schema";

// Reads and checks the header of a locked backup. Anything malformed throws BackupLockError before a key is derived.
export function parseLockHeader(bytes: Uint8Array): LockHeader {
  if (bytes.byteLength < HEADER_BYTES + TAG_BYTES) throw new BackupLockError("This file is too short to be a locked backup.");
  const head = Buffer.from(bytes.subarray(0, HEADER_BYTES));
  if (head.subarray(0, MAGIC_BYTES).toString("ascii") !== LOCK_MAGIC) {
    throw new BackupLockError("This file is not a locked Oakportal backup.");
  }
  const fields = lockHeaderFieldsSchema.safeParse({
    formatVersion: head[8],
    kdfId: head[9],
    logN: head[10],
    r: head[11],
    p: head[12],
  });
  if (!fields.success) throw new BackupLockError("The locked backup header is not recognised.");
  const lockSalt = head.subarray(13, 13 + SALT_BYTES);
  const fileSalt = head.subarray(13 + SALT_BYTES, 13 + 2 * SALT_BYTES);
  const nonce = head.subarray(13 + 2 * SALT_BYTES, 13 + 2 * SALT_BYTES + NONCE_BYTES);
  return {
    formatVersion: fields.data.formatVersion,
    kdf: { logN: fields.data.logN, r: fields.data.r, p: fields.data.p },
    lockSalt: Buffer.from(lockSalt),
    fileSalt: Buffer.from(fileSalt),
    nonce: Buffer.from(nonce),
  };
}
