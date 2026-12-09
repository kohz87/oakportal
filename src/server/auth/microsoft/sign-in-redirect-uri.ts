import { appUrlOrigin } from "./app-url-origin";
import { MS_CALLBACK_PATH } from "./microsoft-constants";
import { redirectBaseOf } from "./redirect-base-of";

// The redirect URI to register in the Entra app, as sign-in will send it for this request. When this request is on an address sign-in cannot
// run from (an admin on a LAN address, say) the URI of the site's own address (APP_URL) is shown instead, as long as that is https or localhost:
// that is the address people sign in on, and the one saving the switch checks. Null when there is neither (no https address).
export function signInRedirectUri(headers: Headers, env: Record<string, string | undefined> = process.env): string | null {
  const base = redirectBaseOf(headers, env) ?? appUrlOrigin(env.APP_URL);
  return base ? base + MS_CALLBACK_PATH : null;
}
