import { cacheKeyOf } from "./cache-key-of";
import { fetchGraphToken } from "./fetch-graph-token";
import type { GraphCredentials } from "./graph-credentials";
import { writeCachedToken } from "./write-cached-token";

// A new Graph access token, always asked for from Microsoft (never read from the cache), then stored in the cache in place of the old one.
// The connection test uses it, so a permission an admin has just granted is seen by the test and by every later call.
export async function freshGraphToken(settings: GraphCredentials, now: number = Date.now(), timeoutMs?: number): Promise<string> {
  const fresh = await fetchGraphToken(settings, timeoutMs);
  writeCachedToken(cacheKeyOf(settings), fresh.token, fresh.expiresIn, now);
  return fresh.token;
}
