import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "./session-cookie";
import { SESSION_TTL_MS } from "./session-ttl";

// Call from a server action or route handler after signIn() returns a token.
export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}
