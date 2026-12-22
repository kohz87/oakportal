import { clampPage } from "@/lib/sort/clamp-page";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { filterTemplates } from "./filter-templates";

export const TEMPLATE_PAGE_SIZE = 20;

// One page of the templates step: the templates left by the category, the search and the "Selected" view, the page that really
// shows (a page past the end reads as the last one) and its rows. A template added on another page stays chosen: only the view changes.
export function pageTemplates<T extends { id: string; name: string; category: string }>(
  templates: readonly T[],
  category: string,
  query: string,
  selectedOnly: boolean,
  selectedIds: readonly string[],
  page: number,
): { total: number; page: number; rows: T[] } {
  const chosen = new Set(selectedIds);
  const matching = filterTemplates(templates, category, query).filter((template) => !selectedOnly || chosen.has(template.id));
  const current = clampPage(page, matching.length, TEMPLATE_PAGE_SIZE);
  return { total: matching.length, page: current, rows: paginateRows(matching, current, TEMPLATE_PAGE_SIZE) };
}
