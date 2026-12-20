import { checkRateLimit, type RateLimitKey } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import { hashFormToken } from "@/server/forms/hash-form-token";

const HOUR_MS = 60 * 60 * 1000;

// The limits on the two things a stranger can ask for: a PDF (20 per address and 10 per response per hour) and a copy email (3 per response and
// 5 per address per hour, the address hashed in the key). An attempt is recorded only when it is allowed.
export async function checkReceiptRate(input: {
  kind: "pdf" | "mail";
  ip: string | undefined;
  submissionId: string;
  address?: string;
}): Promise<boolean> {
  const keys: RateLimitKey[] =
    input.kind === "pdf"
      ? [
          // No address, no per-address key: callers without one must not share a single bucket. The per-response limit still applies.
          ...(input.ip ? [{ key: "receipt-pdf-address:" + input.ip, limit: 20, windowMs: HOUR_MS }] : []),
          { key: "receipt-pdf-response:" + input.submissionId, limit: 10, windowMs: HOUR_MS },
        ]
      : [
          { key: "receipt-mail-response:" + input.submissionId, limit: 3, windowMs: HOUR_MS },
          { key: "receipt-mail-address:" + hashFormToken((input.address ?? "").toLowerCase()), limit: 5, windowMs: HOUR_MS },
        ];
  const result = await checkRateLimit(keys);
  if (!result.ok) return false;
  for (const { key } of keys) await recordAttempt(key);
  return true;
}
