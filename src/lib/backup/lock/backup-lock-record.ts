import type { LockKdf } from "./lock-header-schema";

// The lock as stored: no password, only the verifier, the scrypt salt and settings, and the sealed key-encryption key.
// kdf is null for a lock stored without its scrypt settings; sealing refuses then.
export type BackupLockRecord = {
  verifier: string;
  lockSalt: Buffer;
  wrappedKey: string | null;
  kdf: LockKdf | null;
  changedAt: Date | null;
};

export type BackupLockValues = {
  passwordVerifier: string | null;
  lockSalt: string | null;
  wrappedKeyCiphertext: string | null;
  scryptLogN: number | null;
  scryptR: number | null;
  scryptP: number | null;
  passwordUpdatedAt: Date | null;
};
