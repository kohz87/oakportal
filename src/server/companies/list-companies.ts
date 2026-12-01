import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { sortRows } from "@/lib/sort/sort-rows";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildCompanyWhere } from "./company-filter-where";
import { COMPANY_LIST_SELECT } from "./company-list-select";
import { companySortValue } from "./company-sort-value";
import { companyStageCounts } from "./company-stage-counts";
import { loadCompanyListLookups } from "./load-company-list-lookups";
import { listCompaniesSchema } from "./schemas";
import { toCompanyListRow } from "./to-company-list-row";

// Lists companies (live only unless includeDeleted) with per-stage counts for the same search and owner filters.
// The order is by name without regard to capitals unless input.sort names a column; the sort covers the whole list, then the page is cut from it.
// Ordering by name loads only ids and names of the whole list; a column sort loads the (small, plain) list fields of every match and the
// owner and address lookups only when that column needs them. Other fields and lookups are loaded for the page alone.
export async function listCompanies(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(listCompaniesSchema, input);
  await requirePermission(ctx, "companies", "read");
  const where = await buildCompanyWhere(ctx, args);
  if (args.stage) where.stage = args.stage;
  const scoped = getScopedDb(ctx);
  const page = args.page ?? 1;
  const limit = args.limit ?? 100;
  const byName = !args.sort || args.sort.key === "name";
  const stageCountsPromise = companyStageCounts(ctx, args);
  let pageFound;
  let total: number;
  if (byName) {
    const names = await scoped.company.findMany({ where, orderBy: [{ id: "asc" }], select: { id: true, name: true } });
    const ids = paginateRows(sortRows(names, { key: "name", dir: args.sort?.dir ?? "asc" }, (row) => row.name), page, limit).map((row) => row.id);
    const full = await scoped.company.findMany({ where: { id: { in: ids } }, select: COMPANY_LIST_SELECT });
    pageFound = ids.flatMap((id) => full.filter((row) => row.id === id));
    total = names.length;
  } else {
    const everyone = await scoped.company.findMany({ where, orderBy: [{ id: "asc" }], select: COMPANY_LIST_SELECT });
    const wide = args.sort?.key === "ownerName" || args.sort?.key === "address";
    const lookups = wide ? await loadCompanyListLookups(ctx, everyone) : null;
    const all = everyone.map((row) => toCompanyListRow(row, lookups && row.ownerUserId ? (lookups.owners.get(row.ownerUserId) ?? null) : null, lookups?.addressOf.get(row.id) ?? null));
    const ordered = sortRows(sortRows(all, { key: "name", dir: "asc" }, companySortValue), args.sort, companySortValue);
    const ids = paginateRows(ordered, page, limit).map((row) => row.id);
    pageFound = ids.flatMap((id) => everyone.filter((row) => row.id === id));
    total = all.length;
  }
  const lookups = await loadCompanyListLookups(ctx, pageFound);
  const rows = pageFound.map((row) => toCompanyListRow(row, row.ownerUserId ? (lookups.owners.get(row.ownerUserId) ?? null) : null, lookups.addressOf.get(row.id) ?? null));
  return { rows, total, stageCounts: await stageCountsPromise };
}
