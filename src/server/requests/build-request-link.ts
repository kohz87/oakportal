import { ValidationError } from "@/lib/errors";

// The public link for a request token: base URL (see publicBaseUrl), then /r/ and the token. Trailing slashes are removed.
export function buildRequestLink(baseUrl: string | undefined, token: string): string {
  const base = (baseUrl ?? "").trim().replace(/\/+$/, "");
  if (!base) throw new ValidationError("Set APP_PUBLIC_URL or APP_URL before sending client links.");
  return base + "/r/" + encodeURIComponent(token);
}
