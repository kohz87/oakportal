const HOUR_MS = 60 * 60 * 1000;

// One reminder per draft per day, and at most five per form per hour.
export const REMINDER_PER_DRAFT_MS = 24 * HOUR_MS;
export const REMINDER_PER_FORM = { limit: 5, windowMs: HOUR_MS };
