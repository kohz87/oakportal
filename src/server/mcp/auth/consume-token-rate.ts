import { checkRateLimit } from "@/lib/auth/rate-limit/check-rate-limit";
import { recordAttempt } from "@/lib/auth/rate-limit/record-attempt";

const TOKEN_RATE = { limit: 120, windowMs: 60 * 1000 };

// Counts one call against the token's per-minute allowance. False when the token has used it up (the call is not recorded).
export async function consumeTokenRate(tokenId: string): Promise<boolean> {
  const key = "mcp:token:" + tokenId;
  const result = await checkRateLimit([{ key, ...TOKEN_RATE }]);
  if (!result.ok) return false;
  await recordAttempt(key);
  return true;
}
