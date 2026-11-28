import { HOUR_MS } from "@/lib/time/ms-constants";

// One reminder per draft per day, and at most five per form per hour.
export const REMINDER_PER_DRAFT_MS = 24 * HOUR_MS;
export const REMINDER_PER_FORM = { limit: 5, windowMs: HOUR_MS };
