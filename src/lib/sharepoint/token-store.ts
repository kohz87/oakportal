export interface CachedToken {
  token: string;
  expiresAt: number;
}

// Access tokens by "tenant|client". Process-local; a restart fetches a new token.
export const tokenStore = new Map<string, CachedToken>();
