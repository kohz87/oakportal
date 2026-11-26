import { PAGES, pageForPath, type NavPage } from "@/lib/nav/routes";

/** The visible page a path belongs to for tab purposes: hidden pages resolve to their nearest visible ancestor. */
export function currentTabPage(pathname: string): NavPage | null {
  let page = pageForPath(pathname);
  while (page && page.hidden && page.parent) {
    const parentId = page.parent;
    page = PAGES.find((p) => p.id === parentId) ?? null;
  }
  return page;
}
