// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
// The same link shape requestPasswordReset sends, so the reset page handles it unchanged.
export function buildSetPasswordLink(token: string, baseUrl: string = process.env.APP_URL ?? "http://localhost:3100"): string {
  return baseUrl + "/reset-password?token=" + encodeURIComponent(token);
}
