import { timingSafeEqual } from "node:crypto";
import { argon2id } from "hash-wasm";
import { ARGON2_VERIFY_MAX } from "./lock-constants";

const PHC = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

// True when the typed password matches the stored verifier. The hash is recomputed from the stored salt and settings and
// compared in constant time. A damaged or unknown verifier is simply "no".
export async function verifyBackupPassword(password: string, verifier: string): Promise<boolean> {
  const match = PHC.exec(verifier);
  if (!match) return false;
  const [memorySize, iterations, parallelism] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (memorySize > ARGON2_VERIFY_MAX.memorySize || iterations > ARGON2_VERIFY_MAX.iterations || parallelism > ARGON2_VERIFY_MAX.parallelism) {
    return false;
  }
  try {
    const expected = Buffer.from(match[5], "base64");
    const actual = await argon2id({
      password,
      salt: Buffer.from(match[4], "base64"),
      parallelism,
      iterations,
      memorySize,
      hashLength: expected.length,
      outputType: "binary",
    });
    return expected.length === actual.length && timingSafeEqual(expected, Buffer.from(actual));
  } catch {
    return false;
  }
}
