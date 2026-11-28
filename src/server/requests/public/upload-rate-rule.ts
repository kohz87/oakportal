import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { HOUR_MS } from "@/lib/time/ms-constants";


// Uploads allowed per request link in an hour. Counted per token hash, so one link cannot flood a vault.
export const UPLOAD_RATE_RULE: RateRule = { limit: 30, windowMs: HOUR_MS };
