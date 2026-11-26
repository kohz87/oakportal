import { createHash } from "node:crypto";
import type { SharePointSettings } from "./sharepoint-settings";

// The cache key holds the tenant, the client and a short fingerprint of the secret. A changed secret gets a new
// token at once. The secret itself is never stored in the key.
export function cacheKeyOf(settings: Pick<SharePointSettings, "tenantId" | "clientId" | "clientSecret">): string {
  const fingerprint = createHash("sha256").update(settings.clientSecret).digest("hex").slice(0, 16);
  return settings.tenantId + "|" + settings.clientId + "|" + fingerprint;
}
