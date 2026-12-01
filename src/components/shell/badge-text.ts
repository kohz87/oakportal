import type { BadgeInfo } from "./types";

// The words a tab count stands for ("5 envelopes waiting for a signer"), for the badge's tooltip and screen-reader text.
// A count with no label gives nothing, so the badge is left as it was.
export function badgeText(badge: BadgeInfo): string | undefined {
  return badge.label ? badge.count + " " + badge.label : undefined;
}
