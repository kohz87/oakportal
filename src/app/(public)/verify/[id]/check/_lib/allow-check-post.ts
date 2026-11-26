import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";
import type { RateRule } from "@/lib/auth/rate-limit/limits";

const RULE: RateRule = { limit: 30, windowMs: 60 * 60 * 1000 };

// PDF checks per certificate id in an hour. Called before the body is read.
export async function allowCheckPost(certificateId: string): Promise<boolean> {
  const key = "verify:check:" + certificateId;
  const result = await checkRateLimit([{ key, ...RULE }]);
  await recordAttempt(key);
  return result.ok;
}
