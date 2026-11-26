import { SESSION_COOKIE_NAME_PLAIN, SESSION_COOKIE_NAME_SECURE } from "./cookie-constants";
import { isCookieSecure } from "./is-cookie-secure";

export function sessionCookieName(): string {
  return isCookieSecure() ? SESSION_COOKIE_NAME_SECURE : SESSION_COOKIE_NAME_PLAIN;
}
