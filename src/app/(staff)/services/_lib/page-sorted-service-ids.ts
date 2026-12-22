import type { Ctx } from "@/lib/ctx/types";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { listServiceSortKeys } from "@/server/client-services/list-service-sort-keys";
import { serviceSortValue } from "./service-sort-value";
import type { ServicesSearch } from "./services-search";

// The services page across all pages, by a column sort or (with none) by company, then service name: the sort keys of every matching service are loaded (and the next deadline only when sorting on it),
// sorted by the words the table shows, and cut into the page asked for. The full rows of just that page are loaded afterwards.
export async function pageSortedServiceIds(ctx: Ctx, search: ServicesSearch, sort: SortState | undefined, page: number, pageSize: number, companyId?: string): Promise<{ ids: string[]; total: number }> {
  const keys = await listServiceSortKeys(ctx, { status: search.status ?? "active", q: search.q, family: search.family, withNext: sort?.key === "next", companyId });
  const ordered = sortRows(keys, sort ?? { key: "company", dir: "asc" }, serviceSortValue);
  return { ids: paginateRows(ordered, page, pageSize).map((row) => row.id), total: ordered.length };
}
