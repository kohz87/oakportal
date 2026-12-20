// Saved drafts and their resume links keep answers for 30 days from the last save, unless the form says otherwise
// (see draft-lifetime-days).
export const DRAFT_TTL_DAYS = 30;

export function draftExpiresAt(now: Date, days: number = DRAFT_TTL_DAYS): Date {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}
