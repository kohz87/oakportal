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

// Submitting a new password from a reset link: at most five tries per link, and twenty per address, in the window.
export const RESET_SUBMIT_PER_TOKEN: RateRule = { limit: 5, windowMs: 60 * MINUTE_MS };
export const RESET_SUBMIT_PER_IP: RateRule = { limit: 20, windowMs: 15 * MINUTE_MS };

export const GLOBAL_SIGN_IN_KEY = "sign-in:global";
export const GLOBAL_RESET_KEY = "reset:global";

export { signInKey } from "./sign-in-key";
export { microsoftSignInKey } from "./microsoft-sign-in-key";
export { resetKey } from "./reset-key";
export { resetSubmitKey } from "./reset-submit-key";
