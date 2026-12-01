import type { ScopedTx } from "@/lib/db/scoped-types";

export type RepeatedPeriod = { feeLineId: string; billingPeriodKey: string; rows: number };

// The fee line and period pairs that have more than one live (not cancelled) row, counted by the database. Rows of archived
// companies are left out, as the billing screens leave them out. Pass a workspace id when the client is not already scoped to one, and a company id to look at one company only.
export async function findRepeatedPeriodKeys(db: Pick<ScopedTx, "billingOccurrence">, workspaceId?: string, companyId?: string): Promise<RepeatedPeriod[]> {
  const groups = await db.billingOccurrence.groupBy({
    by: ["feeLineId", "billingPeriodKey"],
    where: { status: { not: "CANCELLED" }, company: { deletedAt: null }, ...(workspaceId ? { workspaceId } : {}), ...(companyId ? { companyId } : {}) },
    _count: { _all: true },
    having: { id: { _count: { gt: 1 } } },
  });
  return groups.map((group) => ({ feeLineId: group.feeLineId, billingPeriodKey: group.billingPeriodKey, rows: group._count._all }));
}
