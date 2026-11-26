import { cacheKeyOf } from "./cache-key-of";
import { fetchGraphToken } from "./fetch-graph-token";
import { readCachedToken } from "./read-cached-token";
import type { SharePointSettings } from "./sharepoint-settings";
import { writeCachedToken } from "./write-cached-token";

// A Graph access token: from the cache when it is still fresh, else a new one.
export async function getGraphToken(settings: SharePointSettings, now: number = Date.now()): Promise<string> {
  const key = cacheKeyOf(settings);
  const cached = readCachedToken(key, now);
  if (cached) return cached;
  const fresh = await fetchGraphToken(settings);
  writeCachedToken(key, fresh.token, fresh.expiresIn, now);
  return fresh.token;
}
