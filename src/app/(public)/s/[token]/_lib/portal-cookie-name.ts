// The name of the browser cookie that a verified staff hand-off sets for one recipient (kept apart from the access-code cookie).
export function portalCookieName(recipientId: string): string {
  return "oak_portal_" + recipientId;
}
