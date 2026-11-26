import type { RateRule } from "@/lib/auth/rate-limit/limits";

const HOUR_MS = 60 * 60 * 1000;

// Codes that may be sent to one signer in an hour.
export const CODE_REQUEST_RULE: RateRule = { limit: 5, windowMs: HOUR_MS };

export function codeRequestKey(recipientId: string): string {
  return "esign:code-request:" + recipientId;
}
