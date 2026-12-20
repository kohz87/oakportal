import { normalizeResponseTags } from "./normalize-response-tags";
import { RESPONSE_STATUS_FILTERS, type ResponseFilter, type ResponseStatusFilter } from "./response-filter";

const PAGE_SIZES: readonly number[] = [8, 25, 50, 100, 200];

// The list's query words (status, q, tag, notTag, from, to, page, size) read into a filter. A bad value falls back to its default; nothing throws.
export function parseResponseFilter(params: Record<string, string | string[] | undefined>): {
  filter: ResponseFilter;
  page: number;
  pageSize: number;
} {
  const values = (name: string): string[] => {
    const raw = params[name];
    if (raw === undefined) return [];
    return Array.isArray(raw) ? raw : [raw];
  };
  const first = (name: string): string => values(name)[0] ?? "";
  const dayOrNull = (raw: string): string | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const date = new Date(raw + "T00:00:00Z");
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw ? null : raw;
  };
  const tagsOf = (name: string): string[] => normalizeResponseTags(values(name).flatMap((value) => value.split(",")));
  const statusWord = first("status");
  const status: ResponseStatusFilter = (RESPONSE_STATUS_FILTERS as readonly string[]).includes(statusWord)
    ? (statusWord as ResponseStatusFilter)
    : "all";
  const page = Number.parseInt(first("page"), 10);
  const size = Number.parseInt(first("size"), 10);
  return {
    filter: {
      status,
      q: first("q").trim().slice(0, 120),
      tags: tagsOf("tag"),
      notTags: tagsOf("notTag"),
      from: dayOrNull(first("from")),
      to: dayOrNull(first("to")),
    },
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: PAGE_SIZES.includes(size) ? size : 50,
  };
}
