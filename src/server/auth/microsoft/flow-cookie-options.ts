import { MS_CALLBACK_PATH, MS_FLOW_TTL_SECONDS } from "./microsoft-constants";

// Options of the flow cookie: httpOnly, SameSite=Lax (Microsoft's redirect back is a top-level GET), only the callback path,
// Secure when the site is on https, and gone after ten minutes. clear true gives the options that remove it.
export function flowCookieOptions(secure: boolean, clear: boolean = false) {
  return { httpOnly: true, sameSite: "lax" as const, secure, path: MS_CALLBACK_PATH, maxAge: clear ? 0 : MS_FLOW_TTL_SECONDS };
}
