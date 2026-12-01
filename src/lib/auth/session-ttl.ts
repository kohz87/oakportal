// A session lasts 12 hours from sign-in, or 14 days when the person ticked "Keep me signed in". The cookie, the token and the Session row use the same value.
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const REMEMBER_SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;
// The "was signed in" marker cookie outlives a remembered session, so the sign-in page can say the session ended.
export const SEEN_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
