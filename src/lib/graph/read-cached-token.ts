import { tokenStore } from "./token-store";

// The cached token for a key, or null when there is none or it has expired.
export function readCachedToken(key: string, now: number): string | null {
  const entry = tokenStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    tokenStore.delete(key);
    return null;
  }
  return entry.token;
}
