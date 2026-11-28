import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";


// Counted views per address and form in an hour. A browser that keeps cookies counts once per session; this stops a
// caller that throws its cookie away from inflating the number.
export const FORM_VIEW_IP_RATE_RULE: RateRule = { limit: 10, windowMs: HOUR_MS };

// Counted views per form in an hour, across every address.
export const FORM_VIEW_RATE_RULE: RateRule = { limit: 3000, windowMs: HOUR_MS };
