import type { NavPage } from "@/lib/nav/routes";
import type { BadgeInfo, BadgeMap } from "./types";

/** The live count for a page, or null when the page has no badge key or the count is zero. */
export function pageBadge(page: NavPage, badges: BadgeMap): BadgeInfo | null {
  if (!page.badgeKey) return null;
  const info = badges[page.badgeKey];
  return info && info.count > 0 ? info : null;
}
