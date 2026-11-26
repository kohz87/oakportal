import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";
import { hashAccessToken } from "@/server/esigning/public/hash-access-token";

const RULE: RateRule = { limit: 120, windowMs: 60 * 60 * 1000 };

// Counts every POST on a signing link, per token hash. Called before any body is read.
export async function allowLinkPost(token: string): Promise<boolean> {
  const key = "esign:post:" + hashAccessToken(token);
  const result = await checkRateLimit([{ key, ...RULE }]);
  await recordAttempt(key);
  return result.ok;
}
