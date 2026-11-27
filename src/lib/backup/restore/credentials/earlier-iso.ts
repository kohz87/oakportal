// The earlier of two ISO dates. null means "never" (no expiry), so the other one wins.
export function earlierIso(a: string | null | undefined, b: string | null | undefined): string | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return a <= b ? a : b;
}
