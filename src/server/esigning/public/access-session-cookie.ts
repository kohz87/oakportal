// Proof that this browser entered the right one-time code. Bound to the recipient and its session version, so a new
// code round (sessionVersion bump) or a lock invalidates it. Signed with a key the caller passes in (ENCRYPTION_KEY).
export const ACCESS_SESSION_TTL_MS = 30 * 60 * 1000;
export { makeAccessSessionValue } from "./make-access-session-value";
export { checkAccessSessionValue } from "./check-access-session-value";
