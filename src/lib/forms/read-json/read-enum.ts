// One of a fixed list of strings, matched exactly (no trimming, no case folding). Anything else gives the fallback.
export function readEnum<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
  return typeof raw === "string" && allowed.includes(raw as T) ? (raw as T) : fallback;
}
