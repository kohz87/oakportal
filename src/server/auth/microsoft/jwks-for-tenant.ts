import { createRemoteJWKSet, type JWTVerifyGetKey } from "jose";
import { MS_LOGIN_BASE, MS_TIMEOUT_MS } from "./microsoft-constants";

const cache = new Map<string, JWTVerifyGetKey>();

// The tenant's signing keys, fetched from Microsoft and kept by jose (it re-reads them when a token names a key it does not have).
// Page: https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc (the JWKS address is discovery/v2.0/keys).
export function jwksForTenant(tenantId: string): JWTVerifyGetKey {
  let keys = cache.get(tenantId);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(MS_LOGIN_BASE + "/" + encodeURIComponent(tenantId) + "/discovery/v2.0/keys"), { timeoutDuration: MS_TIMEOUT_MS });
    cache.set(tenantId, keys);
  }
  return keys;
}
