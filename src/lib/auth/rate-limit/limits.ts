// Rate-limit rules and keys. Key builders live in their own files and are re-exported here.
const MINUTE_MS = 60 * 1000;

export interface RateRule {
  limit: number;
  windowMs: number;
}

export const SIGN_IN_PER_ACCOUNT: RateRule = { limit: 5, windowMs: 15 * MINUTE_MS };
export const SIGN_IN_GLOBAL: RateRule = { limit: 100, windowMs: 15 * MINUTE_MS };
export const RESET_PER_ACCOUNT: RateRule = { limit: 3, windowMs: 60 * MINUTE_MS };
export const RESET_GLOBAL: RateRule = { limit: 30, windowMs: 60 * MINUTE_MS };

export const GLOBAL_SIGN_IN_KEY = "sign-in:global";
export const GLOBAL_RESET_KEY = "reset:global";

export { signInKey } from "./sign-in-key";
export { resetKey } from "./reset-key";
