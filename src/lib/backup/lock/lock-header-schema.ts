import { z } from "zod";
import { KDF_SCRYPT, LOCK_FORMAT_VERSION, SCRYPT_MAX_MEMORY } from "./lock-constants";
import { scryptMemoryBytes } from "./scrypt-memory-bytes";

// Bounds on the header fields, checked before any key is derived from a file a person handed us.
export const lockHeaderFieldsSchema = z
  .object({
    formatVersion: z.literal(LOCK_FORMAT_VERSION),
    kdfId: z.literal(KDF_SCRYPT),
    logN: z.number().int().min(14).max(20),
    r: z.number().int().min(1).max(16),
    p: z.number().int().min(1).max(4),
  })
  .refine((v) => scryptMemoryBytes(v) <= SCRYPT_MAX_MEMORY, "The key derivation settings need too much memory.");

export type LockKdf = { logN: number; r: number; p: number };

export type LockHeader = {
  formatVersion: number;
  kdf: LockKdf;
  lockSalt: Buffer;
  fileSalt: Buffer;
  nonce: Buffer;
};
