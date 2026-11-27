// True when a LINK_RESENT event sent no mail. New rows say so ({ emailed: false }); older rows have no metadata, so the
// caller's fallback (share-link envelope, or a signer without email) decides.
export function wasNotEmailed(metadata: unknown, fallback = false): boolean {
  const emailed = typeof metadata === "object" && metadata !== null ? (metadata as Record<string, unknown>).emailed : undefined;
  return typeof emailed === "boolean" ? !emailed : fallback;
}
