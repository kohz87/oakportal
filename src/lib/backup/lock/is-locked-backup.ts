import { LOCK_MAGIC, MAGIC_BYTES } from "./lock-constants";

// True when the bytes start with the locked-backup magic. Reads only the first eight bytes.
export function isLockedBackup(bytes: Uint8Array): boolean {
  if (bytes.byteLength < MAGIC_BYTES) return false;
  return Buffer.from(bytes.subarray(0, MAGIC_BYTES)).toString("ascii") === LOCK_MAGIC;
}
