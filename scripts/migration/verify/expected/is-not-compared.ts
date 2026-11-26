// Fields never compared: tokens (new on every run), ciphertext (random IV on every write) , the migrator-set update time and deletedAt (migrated soft-deleted rows get the run time, S3).
export function isNotCompared(field: string): boolean {
  return /token|encrypted|^updatedAt$|^deletedAt$/i.test(field);
}
