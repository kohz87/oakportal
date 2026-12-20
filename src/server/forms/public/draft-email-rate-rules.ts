import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";

// Emails sent with a saved draft's link: per draft and per form, in an hour. A stranger can trigger these, so they are limited.
export const DRAFT_EMAIL_PER_DRAFT: RateRule = { limit: 3, windowMs: HOUR_MS };
export const DRAFT_EMAIL_PER_FORM: RateRule = { limit: 30, windowMs: HOUR_MS };
