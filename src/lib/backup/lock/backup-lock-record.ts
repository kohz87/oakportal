// The lock as stored: no password, only the verifier, the scrypt salt and the sealed key-encryption key.
export type BackupLockRecord = {
  verifier: string;
  lockSalt: Buffer;
  wrappedKey: string | null;
  changedAt: Date | null;
};

export type BackupLockValues = {
  passwordVerifier: string | null;
  lockSalt: string | null;
  wrappedKeyCiphertext: string | null;
  passwordUpdatedAt: Date | null;
};
