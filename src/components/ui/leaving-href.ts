export interface ClickedLink {
  /** The link's full address (anchor.href). */
  href: string;
  /** The link's target attribute ("" when it has none). */
  target: string;
  /** True for a download link. */
  download: boolean;
  /** Which mouse button, and whether a modifier key (new tab, new window) was held. */
  button: number;
  modified: boolean;
}

// The path to go to when a click on this link would leave the current page, or null when the click goes somewhere else
// (a new tab, a download, another site) or only moves within the same page (a #section link).
export function leavingHref(link: ClickedLink, currentUrl: string): string | null {
  if (link.button !== 0 || link.modified || link.download) return null;
  if (link.target !== "" && link.target !== "_self") return null;
  let target: URL;
  let current: URL;
  try {
    target = new URL(link.href);
    current = new URL(currentUrl);
  } catch {
    return null;
  }
  if (target.origin !== current.origin) return null;
  if (target.pathname === current.pathname && target.search === current.search) return null;
  return target.pathname + target.search + target.hash;
}
