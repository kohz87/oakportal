import { tokenStore } from "./token-store";

// Forgets every cached token. Used by tests. The app forgets a single token when Graph answers 401 to it (forgetGraphToken), and the
// connection test replaces its token with a fresh one (freshGraphToken).
export function clearTokenCache(): void {
  tokenStore.clear();
}
