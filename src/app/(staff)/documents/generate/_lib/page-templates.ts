import { clampPage } from "@/lib/sort/clamp-page";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { filterTemplates } from "./filter-templates";

export const TEMPLATE_PAGE_SIZE = 20;

// One page of the templates step: the templates left by the category and the search, the page that really shows (a page past the end reads as the last one) and its rows.
export function pageTemplates<T extends { id: string; name: string; category: string }>(templates: readonly T[], category: string, query: string, page: number): { total: number; page: number; rows: T[] } {
  const matching = filterTemplates(templates, category, query);
  const current = clampPage(page, matching.length, TEMPLATE_PAGE_SIZE);
  return { total: matching.length, page: current, rows: paginateRows(matching, current, TEMPLATE_PAGE_SIZE) };
}
