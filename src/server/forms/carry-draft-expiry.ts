// A draft made only to carry answers from one page to the next (a Continue or Back on a paged form) is kept for a week.
export const CARRY_DRAFT_TTL_DAYS = 7;

export function carryDraftExpiresAt(now: Date): Date {
  return new Date(now.getTime() + CARRY_DRAFT_TTL_DAYS * 24 * 60 * 60 * 1000);
}
