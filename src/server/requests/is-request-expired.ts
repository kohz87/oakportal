// True once the expiry moment has passed. No expiry date means the link never expires.
export function isRequestExpired(expiresAt: Date | null, now: Date): boolean {
  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}
