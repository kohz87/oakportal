import { SECRET_PLAIN_PREFIX } from "./constants";

export type DecodedSecret = { locked: false; value: string } | { locked: true };

// Oakcloud stores a connector secret as "oakcloud-plain:" plus the value when its key could open the value at backup time.
// Anything else is reported as locked: it is never guessed at.
export function decodeOakcloudSecret(stored: unknown): DecodedSecret {
  if (typeof stored !== "string" || !stored.startsWith(SECRET_PLAIN_PREFIX)) return { locked: true };
  return { locked: false, value: stored.slice(SECRET_PLAIN_PREFIX.length) };
}
