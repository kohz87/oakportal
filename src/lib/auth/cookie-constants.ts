export const SESSION_COOKIE_NAME_SECURE = "__Host-op_session";
export const SESSION_COOKIE_NAME_PLAIN = "op_session";
// A marker, not a session: it outlives the session cookie of a remembered sign-in, so a visit after the session ended can say so.
export const SEEN_COOKIE_NAME_SECURE = "__Host-op_session-seen";
export const SEEN_COOKIE_NAME_PLAIN = "op_session-seen";
