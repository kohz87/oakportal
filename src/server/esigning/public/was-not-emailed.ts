// True when a LINK_RESENT event's metadata says no mail was sent ({ emailed: false }).
export function wasNotEmailed(metadata: unknown): boolean {
  return typeof metadata === "object" && metadata !== null && (metadata as Record<string, unknown>).emailed === false;
}
