import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME_PLAIN, SESSION_COOKIE_NAME_SECURE, sessionCookieName } from "./cookie-secure";
import { rememberCookieName } from "./remember-cookie-name";
import { seenCookieName } from "./seen-cookie-name";
import { sessionCookieOptions } from "./session-cookie";

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(sessionCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
  store.set(rememberCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
  store.set(seenCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
  // Also drop a leftover cookie under the other name (for example after COOKIE_SECURE changed).
  const other = sessionCookieName() === SESSION_COOKIE_NAME_SECURE ? SESSION_COOKIE_NAME_PLAIN : SESSION_COOKIE_NAME_SECURE;
  if (store.has(other) && other === SESSION_COOKIE_NAME_PLAIN) {
    store.set(other, "", { ...sessionCookieOptions(), secure: false, maxAge: 0 });
  }
}
