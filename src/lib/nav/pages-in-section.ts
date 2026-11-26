import { PAGES } from "./pages";
import type { NavPage, NavSectionId } from "./types";

/** Pages in a section, in map order. Hidden pages are left out unless includeHidden is set. */
export function pagesInSection(
  section: NavSectionId,
  options: { includeHidden?: boolean } = {},
): NavPage[] {
  return PAGES.filter((p) => p.section === section && (options.includeHidden === true || !p.hidden));
}
