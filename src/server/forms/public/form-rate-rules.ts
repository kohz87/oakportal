import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";


// Posts (save, upload, submit) per address and form in an hour.
export const FORM_IP_RATE_RULE: RateRule = { limit: 60, windowMs: HOUR_MS };

// Posts per address in an hour across every form, so one address cannot spread its posts over many forms.
export const FORM_GLOBAL_IP_RATE_RULE: RateRule = { limit: 300, windowMs: HOUR_MS };

// Posts per form in an hour, across every address.
export const FORM_RATE_RULE: RateRule = { limit: 600, windowMs: HOUR_MS };
