export function isBcryptHash(passwordHash: string): boolean {
  return /^\$2[aby]\$/.test(passwordHash);
}
