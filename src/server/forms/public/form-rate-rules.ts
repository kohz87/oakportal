import type { RateRule } from "@/lib/auth/rate-limit/limits";

const HOUR_MS = 60 * 60 * 1000;

// Posts (save, upload, submit) per address and form in an hour.
export const FORM_IP_RATE_RULE: RateRule = { limit: 60, windowMs: HOUR_MS };

// Posts per form in an hour, across every address.
export const FORM_RATE_RULE: RateRule = { limit: 600, windowMs: HOUR_MS };
