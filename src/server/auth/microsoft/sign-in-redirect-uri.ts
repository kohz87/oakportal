import { MS_CALLBACK_PATH } from "./microsoft-constants";
import { redirectBaseOf } from "./redirect-base-of";

// The redirect URI to register in the Entra app, exactly as sign-in will send it for this request; null when there is none (no https address).
export function signInRedirectUri(headers: Headers): string | null {
  const base = redirectBaseOf(headers);
  return base ? base + MS_CALLBACK_PATH : null;
}
