// Oakcloud stores some hashes as Argon2id (or Argon2i) PHC strings.
export function isArgon2Hash(passwordHash: string): boolean {
  return passwordHash.startsWith("$argon2id$") || passwordHash.startsWith("$argon2i$");
}
