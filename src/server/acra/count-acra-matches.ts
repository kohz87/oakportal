import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";

// The most matches of a search that are counted; a search with more reads "2,000+".
export const ACRA_COUNT_CAP = 2000;

// How many records match the list on the page asked for. With a search the count stops at ACRA_COUNT_CAP and says whether it stopped there.
// With no search, a page before the last takes the count the last sync saved (counting 470,000 rows on every page would be slow). That
// count can be too low (a failed or refused sync leaves its new rows behind), so the last page it gives, or a page past it, counts the rows.
export async function countAcraMatches(ctx: Ctx, query: string, where: Prisma.AcraEntityWhereInput, page: number, pageSize: number): Promise<{ total: number; more: boolean }> {
  const db = getScopedDb(ctx);
  if (!query) {
    const state = await db.acraSyncState.findFirst({ where: { id: "main" }, select: { entityCount: true } });
    if (state && page < Math.ceil(state.entityCount / pageSize)) return { total: state.entityCount, more: false };
    return { total: await db.acraEntity.count(), more: false };
  }
  const counted = await db.acraEntity.count({ where, take: ACRA_COUNT_CAP + 1 });
  return counted > ACRA_COUNT_CAP ? { total: ACRA_COUNT_CAP, more: true } : { total: counted, more: false };
}
