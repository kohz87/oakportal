import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { loadCompanyNames } from "./load-company-names";

// The ids of one page of the vault queue in a column's order. A sort needs the whole matching list in order, so only the sort
// fields of every match are read; the caller loads the page's rows in full. The order is what the screen shows: names sort as
// the list shows them (a code name by its readable name), category and sub-category by their words, all without regard to
// capitals, and a missing value goes last in both directions. Matches that tie keep the newest first.
export async function sortVaultIds(ctx: Ctx, where: object, sort: SortState, page: number, pageSize: number): Promise<string[]> {
  const keys = await getScopedDb(ctx).document.findMany({
    where: where as never,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, fileName: true, documentType: true, category: true, subCategory: true, companyId: true, createdAt: true },
  });
  const names = await loadCompanyNames(ctx, [...new Set(keys.flatMap((row) => (row.companyId ? [row.companyId] : [])))]);
  const sorted = sortRows(keys, sort, (row, key) => {
    const company = row.companyId ? (names.get(row.companyId) ?? null) : null;
    if (key === "fileName") return readableFileName({ fileName: row.fileName, category: row.category, companyName: company, createdAt: row.createdAt });
    if (key === "companyName") return company;
    if (key === "category") return row.category ? humanizeEnum(row.category) : null;
    if (key === "subCategory") return row.subCategory ? humanizeEnum(row.subCategory) : null;
    if (key === "uploaded") return row.createdAt;
    return row.documentType;
  });
  return paginateRows(sorted, page, pageSize).map((row) => row.id);
}
