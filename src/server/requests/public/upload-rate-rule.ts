import type { RateRule } from "@/lib/auth/rate-limit/limits";

const HOUR_MS = 60 * 60 * 1000;

// Uploads allowed per request link in an hour. Counted per token hash, so one link cannot flood a vault.
export const UPLOAD_RATE_RULE: RateRule = { limit: 30, windowMs: HOUR_MS };
