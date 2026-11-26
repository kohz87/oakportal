import { pageForPath } from "./page-for-path";
import type { NavSectionId } from "./types";

/** The section a URL path belongs to, or null when no page matches. */
export function sectionOfPath(pathname: string): NavSectionId | null {
  return pageForPath(pathname)?.section ?? null;
}
