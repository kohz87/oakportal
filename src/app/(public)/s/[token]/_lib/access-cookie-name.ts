// The per-recipient cookie that proves the one-time code was entered.
export function accessCookieName(recipientId: string): string {
  return "oak_sign_" + recipientId;
}
