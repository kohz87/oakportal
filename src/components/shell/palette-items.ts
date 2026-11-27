import { PAGES } from "@/lib/nav/routes";
import { CLIENT_LINK_PREVIEW_HREF } from "./profile-menu-links";
import type { SearchExtraItem } from "./types";

export interface PaletteItem {
  id: string;
  label: string;
  href: string;
  hint: string;
}

const MAX_RESULTS = 12;
// Pages shown first; the rest of the room goes to clients and people found on the server.
const MAX_PAGES = 8;

// Hidden pages that are still good jump targets, as in the mockup (new company, BizFile, new contact, upload, generate, signature).
const JUMP_HIDDEN = new Set(["generate", "companynew", "bizfile", "contactnew", "vaultupload", "signature"]);

// Visible pages plus those hidden pages. Pages with dynamic segments need a record id, so they are not jump targets.
const PAGE_ITEMS: readonly PaletteItem[] = PAGES.filter((p) => (!p.hidden || JUMP_HIDDEN.has(p.id)) && !p.path.includes("["))
  .sort((a, b) => Number(a.hidden === true) - Number(b.hidden === true))
  .map((p) => ({
    id: "page-" + p.id,
    // The dock says Home; the palette says Dashboard, as the mockup does.
    label: p.id === "dashboard" ? "Dashboard" : p.label,
    href: p.path,
    hint: p.section === "setup" ? "Setup" : "Page",
  }))
  .concat([{ id: "page-clientlink", label: "Preview a client link", href: CLIENT_LINK_PREVIEW_HREF, hint: "Page" }]);

/**
 * Palette results for a query: pages matched on label, then the found items (clients, people) as they are. Found items
 * come from a server search that already matched them (a contact also matches on email or phone), so they are not
 * filtered again by label.
 */
export function filterPaletteItems(query: string, found: readonly SearchExtraItem[]): PaletteItem[] {
  const needle = query.trim().toLowerCase();
  const pages = needle === "" ? PAGE_ITEMS : PAGE_ITEMS.filter((item) => item.label.toLowerCase().includes(needle));
  const foundItems: PaletteItem[] = found.map((item) => ({ ...item, hint: item.hint ?? "Result" }));
  const room = foundItems.length === 0 ? MAX_RESULTS : Math.max(MAX_PAGES, MAX_RESULTS - foundItems.length);
  return pages.slice(0, room).concat(foundItems).slice(0, MAX_RESULTS);
}
