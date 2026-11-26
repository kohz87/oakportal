import { argon2Verify } from "hash-wasm";
import { compare } from "bcryptjs";
import { isArgon2Hash } from "./is-argon2-hash";
import { isBcryptHash } from "./is-bcrypt-hash";

// Checks a password against a bcrypt or Argon2 hash. An unknown format or a damaged hash is simply "no".
export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  try {
    if (isArgon2Hash(passwordHash)) return await argon2Verify({ password, hash: passwordHash });
    if (isBcryptHash(passwordHash)) return await compare(password, passwordHash);
    return false;
  } catch {
    return false;
  }
}
