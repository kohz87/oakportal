import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { StoredFinancialPeriod } from "./first-fye-text";

// The financial periods stored for a company (start and end only), earliest first, for the First FYE on the overview. Workspace-scoped.
export async function loadStoredFinancialPeriods(ctx: Ctx, companyId: string): Promise<StoredFinancialPeriod[]> {
  const rows = await getScopedDb(ctx).companyFinancialPeriod.findMany({
    where: { companyId },
    select: { periodStart: true, periodEnd: true },
    orderBy: { periodStart: "asc" },
  });
  return rows;
}
