import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";

export type RateFreshness = {
  /** The date of the newest MAS rate (daily or monthly), or null when none has been imported. */
  latestMasDayKey: string | null;
  /** When the newest MAS rate was imported, as an ISO time, or null. */
  lastImportedAt: string | null;
};

// How current the imported MAS rates are, for the warning on the Exchange rates page. Manual rates do not count: they are typed in by hand.
export async function loadRateFreshness(ctx: Ctx): Promise<RateFreshness> {
  await requirePermission(ctx, "fx", "read");
  const where = { rateType: { in: ["MAS_DAILY_RATE", "MAS_MONTHLY_RATE"] as ("MAS_DAILY_RATE" | "MAS_MONTHLY_RATE")[] } };
  const db = getScopedDb(ctx);
  const [newest, imported] = await Promise.all([
    db.exchangeRate.findFirst({ where, orderBy: { rateDate: "desc" }, select: { rateDate: true } }),
    db.exchangeRate.findFirst({ where, orderBy: { fetchedAt: "desc" }, select: { fetchedAt: true } }),
  ]);
  return { latestMasDayKey: newest ? storedDayKey(newest.rateDate) : null, lastImportedAt: imported ? imported.fetchedAt.toISOString() : null };
}
