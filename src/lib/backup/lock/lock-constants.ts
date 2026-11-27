// Fixed layout of a locked backup file and its key derivation settings.
// Header (57 bytes): magic(8) version(1) kdf(1) logN(1) r(1) p(1) lockSalt(16) fileSalt(16) nonce(12).
// Then the GCM tag (16 bytes), then the ciphertext. The header is the AES-GCM additional data.
export const LOCK_MAGIC = "OAKBKLK1";
export const LOCK_FORMAT_VERSION = 1;
export const KDF_SCRYPT = 1;
export const SALT_BYTES = 16;
export const NONCE_BYTES = 12;
export const TAG_BYTES = 16;
export const KEY_BYTES = 32;
export const MAGIC_BYTES = 8;
export const HEADER_BYTES = MAGIC_BYTES + 5 + SALT_BYTES + SALT_BYTES + NONCE_BYTES;
export const SCRYPT_DEFAULT = { logN: 17, r: 8, p: 1 } as const;
export const SCRYPT_MAX_MEMORY = 256 * 1024 * 1024;
export const FILE_KEY_INFO = "oakportal backup file key v1";
// The verifier costs about as much to attack as the scrypt key-encryption key (64 MiB, 3 passes).
export const ARGON2_VERIFIER = { memorySize: 65536, iterations: 3, parallelism: 1, hashLength: 32 } as const;
// A stored verifier may come from an older release with weaker settings; these bounds only stop absurd values.
export const ARGON2_VERIFY_MAX = { memorySize: 262144, iterations: 12, parallelism: 8 } as const;
export const LOCKED_BACKUP_EXTENSION = ".oakbackup";
export const LOCKED_BACKUP_MIME_TYPE = "application/x-oakportal-backup";
