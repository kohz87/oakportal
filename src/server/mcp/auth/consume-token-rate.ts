import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";

const TOKEN_RATE = { limit: 120, windowMs: 60 * 1000 };

// Counts one tools/call against the token's per-minute allowance, atomically. False when the token has used it up (the call is not recorded).
export async function consumeTokenRate(tokenId: string): Promise<boolean> {
  return consumeRateLimit("mcp:token:" + tokenId, TOKEN_RATE.limit, TOKEN_RATE.windowMs);
}
