import { PAGES } from "@/lib/nav/routes";
import { balanceFoundItems } from "./balance-found-items";
import { CLIENT_LINK_PREVIEW_HREF } from "./profile-menu-links";
import type { SearchExtraItem } from "./types";

export interface PaletteItem {
  id: string;
  label: string;
  href: string;
  hint: string;
  /** A second line under the label, when the result has one. */
  detail?: string;
}

const MAX_RESULTS = 12;
// Pages shown first (at most this many while something else was found); the rest of the room goes to what the server found.
const MAX_PAGES = 4;

// Hidden pages that are still good jump targets, as in the mockup (new company, BizFile, new contact, upload, generate, signature).
const JUMP_HIDDEN = new Set(["generate", "companynew", "bizfile", "contactnew", "vaultupload", "signature"]);

// Visible pages plus those hidden pages. Pages with dynamic segments need a record id, so they are not jump targets.
const PAGE_ITEMS: readonly PaletteItem[] = PAGES.filter((p) => (!p.hidden || JUMP_HIDDEN.has(p.id)) && !p.path.includes("["))
  .sort((a, b) => Number(a.hidden === true) - Number(b.hidden === true))
  .map((p) => ({
    id: "page-" + p.id,
    label: p.label,
    href: p.path,
    hint: p.section === "setup" ? "Setup" : "Page",
  }))
  .concat([{ id: "page-clientlink", label: PAGES.find((p) => p.id === "clientlink")?.label ?? "Preview a client link", href: CLIENT_LINK_PREVIEW_HREF, hint: "Page" }]);

/**
 * Palette results for a query: pages matched on label, then the found items (clients, people, documents, forms) as they are, shared out between the kinds. Found items
 * come from a server search that already matched them (a contact also matches on email or phone), so they are not
 * filtered again by label.
 */
export function filterPaletteItems(query: string, found: readonly SearchExtraItem[]): PaletteItem[] {
  const needle = query.trim().toLowerCase();
  const pages = needle === "" ? PAGE_ITEMS : PAGE_ITEMS.filter((item) => item.label.toLowerCase().includes(needle));
  const foundRoom = MAX_RESULTS - (found.length === 0 ? 0 : Math.min(pages.length, MAX_PAGES));
  const foundItems: PaletteItem[] = balanceFoundItems(found, foundRoom).map((item) => ({ ...item, hint: item.hint ?? "Result" }));
  return pages.slice(0, MAX_RESULTS - foundItems.length).concat(foundItems);
}
