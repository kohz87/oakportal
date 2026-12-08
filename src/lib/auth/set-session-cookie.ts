import { cookies } from "next/headers";
import { sessionCookieName } from "./cookie-secure";
import { rememberCookieName } from "./remember-cookie-name";
import { seenCookieName } from "./seen-cookie-name";
import { sessionCookieOptions } from "./session-cookie";
import { SEEN_COOKIE_TTL_MS } from "./session-ttl";
import { sessionTtlFor } from "./session-ttl-for";

// Call from a server action or route handler after signIn() returns a token.
// remember false leaves out maxAge, so the browser drops the cookie when it closes (the session row still ends on its own).
// The choice is also kept in a marker cookie so a later new session (changing the password) can carry it on.
// A route handler that builds its own redirect passes that response's cookies as the store.
export type CookieStore = { set(name: string, value: string, options: Record<string, unknown>): unknown };

export async function setSessionCookie(token: string, remember: boolean, store?: CookieStore): Promise<void> {
  store ??= await cookies();
  const persistent = remember ? { maxAge: Math.floor(sessionTtlFor(true) / 1000) } : {};
  store.set(sessionCookieName(), token, { ...sessionCookieOptions(), ...persistent });
  if (remember) {
    store.set(rememberCookieName(), "1", { ...sessionCookieOptions(), ...persistent });
    // Outlives the session cookie, so a visit after it ended (a browser that kept it for 14 days) is told the session ended.
    store.set(seenCookieName(), "1", { ...sessionCookieOptions(), maxAge: Math.floor(SEEN_COOKIE_TTL_MS / 1000) });
  } else {
    store.set(rememberCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
    store.set(seenCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
  }
}
