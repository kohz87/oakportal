import { TOKEN_REFRESH_MARGIN_MS } from "./graph-constants";
import { tokenStore } from "./token-store";

// Caches a token until shortly before the time Graph gives as its lifetime.
export function writeCachedToken(key: string, token: string, expiresInSeconds: number, now: number): void {
  tokenStore.set(key, { token, expiresAt: now + expiresInSeconds * 1000 - TOKEN_REFRESH_MARGIN_MS });
}
