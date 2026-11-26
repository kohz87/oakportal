import { PAGES } from "@/lib/nav/routes";
import type { SearchExtraItem } from "./types";

export interface PaletteItem {
  id: string;
  label: string;
  href: string;
  hint: string;
}

const MAX_RESULTS = 12;

// Visible pages only. Pages with dynamic segments need a record id, so they are not jump targets.
const PAGE_ITEMS: readonly PaletteItem[] = PAGES.filter((p) => !p.hidden && !p.path.includes("[")).map((p) => ({
  id: "page-" + p.id,
  label: p.label,
  href: p.path,
  hint: p.section === "setup" ? "Setup" : "Page",
}));

/** Palette results for a query: nav pages plus the extra items, matched on label. */
export function filterPaletteItems(query: string, extra: readonly SearchExtraItem[]): PaletteItem[] {
  const needle = query.trim().toLowerCase();
  const extraItems: PaletteItem[] = extra.map((item) => ({ ...item, hint: item.hint ?? "Result" }));
  const all = PAGE_ITEMS.concat(extraItems);
  const hits = needle === "" ? all : all.filter((item) => item.label.toLowerCase().includes(needle));
  return hits.slice(0, MAX_RESULTS);
}
