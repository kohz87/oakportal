// The memory OpenSSL needs for scrypt: 128 * r * (N + p + 2) bytes. The header bound uses the same formula, so settings that
// pass the check cannot fail later with a memory error that would look like a wrong password.
export function scryptMemoryBytes(kdf: { logN: number; r: number; p: number }): number {
  return 128 * kdf.r * (2 ** kdf.logN + kdf.p + 2);
}
