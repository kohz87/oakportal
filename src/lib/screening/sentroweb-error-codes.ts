// Why a Sentroweb check has no result. Only these codes are stored, never words of Sentroweb's pages.
export const SENTROWEB_ERROR_CODES = [
  "NOT_CONFIGURED",
  "LOGIN_FAILED",
  "MFA_OR_CAPTCHA_REQUIRED",
  "LAYOUT_CHANGED",
  "TIMEOUT",
  "SESSION_EXPIRED",
  "INSUFFICIENT_CREDITS",
  "UNEXPECTED_CREDIT_COST",
  "RESULT_MISMATCH",
  "EVIDENCE_MISSING",
  "INTERRUPTED",
  "UNEXPECTED_ERROR",
] as const;

export type SentrowebErrorCode = (typeof SENTROWEB_ERROR_CODES)[number];
