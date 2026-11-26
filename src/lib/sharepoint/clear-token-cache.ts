import { tokenStore } from "./token-store";

// Forgets every cached token. Used by tests and after settings change.
export function clearTokenCache(): void {
  tokenStore.clear();
}
