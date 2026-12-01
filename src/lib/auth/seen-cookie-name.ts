import { SEEN_COOKIE_NAME_PLAIN, SEEN_COOKIE_NAME_SECURE } from "./cookie-constants";
import { isCookieSecure } from "./is-cookie-secure";

// Name of the "was signed in" marker cookie, with the same Secure rule as the session cookie.
export function seenCookieName(): string {
  return isCookieSecure() ? SEEN_COOKIE_NAME_SECURE : SEEN_COOKIE_NAME_PLAIN;
}
