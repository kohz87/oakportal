// True when a "sent" event records that staff share the link themselves ({ shared: true }). Older events say nothing, and are
// not guessed about.
export function isSharedLink(metadata: unknown): boolean {
  return typeof metadata === "object" && metadata !== null && (metadata as { shared?: unknown }).shared === true;
}
