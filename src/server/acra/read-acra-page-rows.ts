import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import type { SortState } from "@/lib/sort/sort-types";
import { ACRA_DATE_SORT_KEYS } from "./acra-sort-keys";
import { ACRA_ROW_SELECT } from "./acra-row-select";

// The columns that are never blank, so they sort as they are.
const REQUIRED_KEYS = ["uen", "entityName", "entityStatus", "entityType", "dataAsOf"];

// A real stored date is "YYYY-MM-DD"; this range holds those and nothing else ("na" sorts after the 9s, and a blank is null).
const REAL_DATE = { gte: "0", lte: "9999-99-99" };

// How the register writes "nothing" in a text column.
const NOTHING = ["na", "NA"];

// One page of records in the page's order, always with UEN as the last tie-break so no row repeats or goes missing between pages.
// Real values come first in the chosen direction, then every blank and "na", by UEN, whichever way it sorts. A date column holds text, so
// only what is written as a date counts as real there.
export async function readAcraPageRows(ctx: Ctx, where: Prisma.AcraEntityWhereInput, sort: SortState | undefined, skip: number, take: number) {
  const db = getScopedDb(ctx);
  const key = sort?.key ?? "entityName";
  const dir = sort?.dir ?? "asc";
  if (REQUIRED_KEYS.includes(key)) {
    const orderBy: Prisma.AcraEntityOrderByWithRelationInput[] = [{ [key]: dir }, ...(key === "uen" ? [] : [{ uen: "asc" as const }])];
    return db.acraEntity.findMany({ where, orderBy, skip, take, select: ACRA_ROW_SELECT });
  }
  const isDate = ACRA_DATE_SORT_KEYS.includes(key);
  const real = { AND: [where, isDate ? { [key]: REAL_DATE } : { [key]: { not: null, notIn: NOTHING } }] };
  const other = { AND: [where, { OR: [{ [key]: null }, ...(isDate ? [{ [key]: { lt: REAL_DATE.gte } }, { [key]: { gt: REAL_DATE.lte } }] : [{ [key]: { in: NOTHING } }])] }] };
  const realCount = await db.acraEntity.count({ where: real });
  const first = skip < realCount ? await db.acraEntity.findMany({ where: real, orderBy: [{ [key]: dir }, { uen: "asc" }], skip, take, select: ACRA_ROW_SELECT }) : [];
  if (first.length >= take) return first;
  const rest = await db.acraEntity.findMany({ where: other, orderBy: { uen: "asc" }, skip: Math.max(0, skip - realCount), take: take - first.length, select: ACRA_ROW_SELECT });
  return [...first, ...rest];
}
