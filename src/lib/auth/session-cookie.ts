import { isCookieSecure } from "./cookie-secure";

// Cookie options for the staff session. The name comes from sessionCookieName() in cookie-secure.ts.
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isCookieSecure(),
    path: "/",
  };
}
