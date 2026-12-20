import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";

// Page steps (Continue and Back) per address and form in an hour. Steps write drafts but send no mail or PDF, so their
// limits are separate from the save and submit limits: a person paging through a long form never uses those up.
export const FORM_STEP_IP_RATE_RULE: RateRule = { limit: 240, windowMs: HOUR_MS };

// Steps per address across every form in an hour.
export const FORM_STEP_GLOBAL_IP_RATE_RULE: RateRule = { limit: 900, windowMs: HOUR_MS };

// Steps per form in an hour, across every address.
export const FORM_STEP_RATE_RULE: RateRule = { limit: 3000, windowMs: HOUR_MS };
