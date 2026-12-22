import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import type { SortState } from "@/lib/sort/sort-types";
import { ACRA_DATE_SORT_KEYS } from "./acra-sort-keys";
import { ACRA_ROW_SELECT } from "./acra-row-select";

// The columns that are never blank, so they sort without the "blanks last" option (Prisma accepts it on optional columns only).
const REQUIRED_KEYS = ["uen", "entityName", "entityStatus", "entityType", "dataAsOf"];

// A real stored date is "YYYY-MM-DD"; this range holds those and nothing else ("na" sorts after the 9s, and a blank is null).
const REAL_DATE = { gte: "0", lte: "9999-99-99" };

// One page of records in the page's order, always with UEN as the last tie-break so no row repeats or goes missing between pages.
// Text columns put blanks last either way. A date column holds text, so its real dates come first in the chosen direction and then every
// blank and "na", by UEN, whichever way it sorts.
export async function readAcraPageRows(ctx: Ctx, where: Prisma.AcraEntityWhereInput, sort: SortState | undefined, skip: number, take: number) {
  const db = getScopedDb(ctx);
  const key = sort?.key ?? "entityName";
  const dir = sort?.dir ?? "asc";
  if (!ACRA_DATE_SORT_KEYS.includes(key)) {
    const orderBy = [{ [key]: REQUIRED_KEYS.includes(key) ? dir : { sort: dir, nulls: "last" } }, ...(key === "uen" ? [] : [{ uen: "asc" as const }])] as Prisma.AcraEntityOrderByWithRelationInput[];
    return db.acraEntity.findMany({ where, orderBy, skip, take, select: ACRA_ROW_SELECT });
  }
  const real = { AND: [where, { [key]: REAL_DATE }] };
  const other = { AND: [where, { OR: [{ [key]: null }, { [key]: { lt: REAL_DATE.gte } }, { [key]: { gt: REAL_DATE.lte } }] }] };
  const realCount = await db.acraEntity.count({ where: real });
  const first = skip < realCount ? await db.acraEntity.findMany({ where: real, orderBy: [{ [key]: dir }, { uen: "asc" }], skip, take, select: ACRA_ROW_SELECT }) : [];
  if (first.length >= take) return first;
  const rest = await db.acraEntity.findMany({ where: other, orderBy: { uen: "asc" }, skip: Math.max(0, skip - realCount), take: take - first.length, select: ACRA_ROW_SELECT });
  return [...first, ...rest];
}
