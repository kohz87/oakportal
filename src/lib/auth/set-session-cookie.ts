import { cookies } from "next/headers";
import { sessionCookieName } from "./cookie-secure";
import { sessionCookieOptions } from "./session-cookie";
import { SESSION_TTL_MS } from "./session-ttl";

// Call from a server action or route handler after signIn() returns a token.
// remember false leaves out maxAge, so the browser drops the cookie when it closes (the session row still ends on its own).
export async function setSessionCookie(token: string, remember = true): Promise<void> {
  const store = await cookies();
  store.set(sessionCookieName(), token, {
    ...sessionCookieOptions(),
    ...(remember ? { maxAge: Math.floor(SESSION_TTL_MS / 1000) } : {}),
  });
}
