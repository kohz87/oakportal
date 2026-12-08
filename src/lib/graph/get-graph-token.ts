import { cacheKeyOf } from "./cache-key-of";
import { freshGraphToken } from "./fresh-graph-token";
import { readCachedToken } from "./read-cached-token";
import type { GraphCredentials } from "./graph-credentials";

// A Graph access token: from the cache when it is still fresh, else a new one (which is then cached).
export async function getGraphToken(settings: GraphCredentials, now: number = Date.now(), timeoutMs?: number): Promise<string> {
  const cached = readCachedToken(cacheKeyOf(settings), now);
  if (cached) return cached;
  return freshGraphToken(settings, now, timeoutMs);
}
