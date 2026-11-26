import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FinancialReviewStatus } from "./financial/financial-types";

// The review status of the financial reading of each given document (Extracted, In review or Approved), keyed by document id.
// Documents with no reading are not in the map.
export async function loadFinancialStatuses(ctx: Ctx, documentIds: string[]): Promise<Map<string, FinancialReviewStatus>> {
  const statuses = new Map<string, FinancialReviewStatus>();
  if (documentIds.length === 0) return statuses;
  const found = await getScopedDb(ctx).vaultFinancialExtraction.findMany({
    where: { documentId: { in: documentIds } },
    select: { documentId: true, reviewStatus: true },
  });
  for (const row of found) statuses.set(row.documentId, row.reviewStatus);
  return statuses;
}
