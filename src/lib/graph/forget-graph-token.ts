import { tokenStore } from "./token-store";

// Drops the cached entry (or entries) that hold this token. Called when Graph answers 401 to it, so the next call asks for a new one.
export function forgetGraphToken(token: string): void {
  for (const [key, entry] of tokenStore) {
    if (entry.token === token) tokenStore.delete(key);
  }
}
