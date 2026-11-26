import { argon2Verify } from "hash-wasm";

// True when the typed password matches the stored verifier. A damaged verifier is simply "no".
export async function verifyBackupPassword(password: string, verifier: string): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash: verifier });
  } catch {
    return false;
  }
}
