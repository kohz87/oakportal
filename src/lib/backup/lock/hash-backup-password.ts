import { randomBytes } from "node:crypto";
import { argon2id } from "hash-wasm";
import { ARGON2_VERIFIER, SALT_BYTES } from "./lock-constants";

// Argon2id verifier of the backup password (PHC string). Stored instead of the password; checks what is typed.
export function hashBackupPassword(password: string): Promise<string> {
  return argon2id({
    password,
    salt: randomBytes(SALT_BYTES),
    parallelism: ARGON2_VERIFIER.parallelism,
    iterations: ARGON2_VERIFIER.iterations,
    memorySize: ARGON2_VERIFIER.memorySize,
    hashLength: ARGON2_VERIFIER.hashLength,
    outputType: "encoded",
  });
}
