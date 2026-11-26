// Fields never compared: tokens (new on every run), ciphertext (random IV on every write) and the migrator-set update time.
export function isNotCompared(field: string): boolean {
  return /token|encrypted|^updatedAt$/i.test(field);
}
