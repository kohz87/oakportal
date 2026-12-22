import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { MINUTE_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { nameCheckRateKey } from "./name-check-rate-key";

// Name checks have their own allowances, so they never use up saves or submits: 20 a minute per address, 120 an hour per address and
// form, and 3,000 an hour per form. Each allowance is taken atomically. A refused check still uses the minute slot it was given.
// With no address, only the per-form allowance applies (no shared bucket for callers without one).
export async function checkNameCheckRate(ip: string | undefined, publicId: string): Promise<boolean> {
  const form = hashFormToken(publicId);
  if (ip) {
    if (!(await consumeRateLimit(nameCheckRateKey(ip, "minute"), 20, MINUTE_MS))) return false;
    if (!(await consumeRateLimit(nameCheckRateKey(ip, "form:" + form), 120, HOUR_MS))) return false;
  }
  return consumeRateLimit("name-check:form:" + form, 3000, HOUR_MS);
}
