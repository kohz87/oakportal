// The "change" note an event carries in its metadata (for example "unlocked" on a CORRECTED event), or null.
export function eventChange(metadata: unknown): string | null {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return null;
  const change = (metadata as Record<string, unknown>).change;
  return typeof change === "string" ? change : null;
}
