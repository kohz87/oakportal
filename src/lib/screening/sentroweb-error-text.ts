import type { SentrowebErrorCode } from "./sentroweb-error-codes";

const TEXTS: Record<SentrowebErrorCode, string> = {
  NOT_CONFIGURED: "Sentroweb is not set up yet.",
  LOGIN_FAILED: "Sentroweb did not accept the saved sign-in.",
  MFA_OR_CAPTCHA_REQUIRED: "Sentroweb asked for an extra step at sign-in, which this check can’t do.",
  LAYOUT_CHANGED: "Sentroweb’s page did not look as expected, so there is no result.",
  TIMEOUT: "Sentroweb took too long to answer.",
  SESSION_EXPIRED: "Sentroweb signed the check out before it was done.",
  INSUFFICIENT_CREDITS: "There are not enough Sentroweb credits for this check.",
  UNEXPECTED_CREDIT_COST: "Sentroweb asked for more credits than expected, so the search was cancelled.",
  RESULT_MISMATCH: "Sentroweb’s answer did not fit the search, so there is no result.",
  EVIDENCE_MISSING: "Sentroweb’s report could not be saved.",
  INTERRUPTED: "The check stopped before it was done.",
  UNEXPECTED_ERROR: "The check could not finish.",
};

// What a person reads for a stored code. A code nobody knows reads as the general one and is never shown itself.
export function sentrowebErrorText(code: string | null): string | null {
  if (!code) return null;
  return Object.hasOwn(TEXTS, code) ? TEXTS[code as SentrowebErrorCode] : TEXTS.UNEXPECTED_ERROR;
}
