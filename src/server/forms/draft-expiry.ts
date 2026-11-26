// Saved drafts and their resume links keep answers for 30 days from the last save.
export const DRAFT_TTL_DAYS = 30;

export function draftExpiresAt(now: Date): Date {
  return new Date(now.getTime() + DRAFT_TTL_DAYS * 24 * 60 * 60 * 1000);
}
