import { cookies } from "next/headers";
import { sessionCookieName } from "./cookie-secure";
import { sessionCookieOptions } from "./session-cookie";
import { SESSION_TTL_MS } from "./session-ttl";

// Call from a server action or route handler after signIn() returns a token.
export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(sessionCookieName(), token, {
    ...sessionCookieOptions(),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}
