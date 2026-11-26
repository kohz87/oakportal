// Identity admin — raw client sanctioned by CONTRACTS §2
// An invitation link works for 7 days. It is separate from the 30 minute password reset link.
export const INVITE_TOKEN_TTL_DAYS = 7;
export const INVITE_TOKEN_TTL_MS = INVITE_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
