// An envelope that ended this way has no expiry left.
const NO_EXPIRY = new Set(["COMPLETED", "DECLINED", "VOIDED"]);

// The expiry the list shows and sorts by. An expired envelope keeps its date: it says when it lapsed.
export function shownExpiry(status: string, expiresAt: Date | null | undefined): Date | null {
  return NO_EXPIRY.has(status) ? null : (expiresAt ?? null);
}
