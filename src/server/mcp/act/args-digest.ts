import { createHash } from "node:crypto";

// A fingerprint of an act call's arguments without its idempotency key. The receipt stores it so a key reused for a different
// call is refused instead of answered with the first call's result. Object keys are sorted at every depth, so the same arguments
// give the same digest whatever order they arrived in.
export function argsDigest(args: Record<string, unknown>): string {
  const canonical = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(canonical);
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => [k, canonical(v)]),
    );
  };
  const rest = { ...args };
  delete rest.idempotencyKey;
  return createHash("sha256").update(JSON.stringify(canonical(rest))).digest("hex");
}
