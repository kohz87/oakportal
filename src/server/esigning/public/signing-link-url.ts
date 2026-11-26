import { publicBaseUrl } from "@/server/requests/public-base-url";
import { decryptText } from "@/lib/crypto/decrypt-text";

// The full signing link for a recipient, rebuilt from the encrypted token. Null when no base URL is configured.
export function signingLinkUrl(accessTokenEncrypted: string | null): string | null {
  const base = publicBaseUrl();
  if (!base || !accessTokenEncrypted) return null;
  return base.replace(/\/+$/, "") + "/s/" + decryptText(accessTokenEncrypted);
}
