// True for the marker a draft keeps for an ID number slot the person cleared: { cleared: true }.
export function isClearedSlot(slot: unknown): boolean {
  return !!slot && typeof slot === "object" && (slot as { cleared?: unknown }).cleared === true;
}
