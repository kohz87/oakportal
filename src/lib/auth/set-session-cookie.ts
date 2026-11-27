import { cookies } from "next/headers";
import { sessionCookieName } from "./cookie-secure";
import { rememberCookieName } from "./remember-cookie-name";
import { sessionCookieOptions } from "./session-cookie";
import { SESSION_TTL_MS } from "./session-ttl";

// Call from a server action or route handler after signIn() returns a token.
// remember false leaves out maxAge, so the browser drops the cookie when it closes (the session row still ends on its own).
// The choice is also kept in a marker cookie so a later new session (changing the password) can carry it on.
export async function setSessionCookie(token: string, remember = true): Promise<void> {
  const store = await cookies();
  const persistent = remember ? { maxAge: Math.floor(SESSION_TTL_MS / 1000) } : {};
  store.set(sessionCookieName(), token, { ...sessionCookieOptions(), ...persistent });
  if (remember) store.set(rememberCookieName(), "1", { ...sessionCookieOptions(), ...persistent });
  else store.set(rememberCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
}
