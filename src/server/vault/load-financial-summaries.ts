import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FinancialReviewStatus } from "./financial/financial-types";

export interface FinancialSummary {
  status: FinancialReviewStatus;
  vendorName: string | null;
  documentNumber: string | null;
  documentDate: Date | null;
  currency: string | null;
  totalCents: number | null;
}

// The financial reading of each given document (review state, vendor, number, date and total), keyed by document id.
// Documents with no reading are not in the map.
export async function loadFinancialSummaries(ctx: Ctx, documentIds: string[]): Promise<Map<string, FinancialSummary>> {
  const summaries = new Map<string, FinancialSummary>();
  if (documentIds.length === 0) return summaries;
  const found = await getScopedDb(ctx).vaultFinancialExtraction.findMany({
    where: { documentId: { in: documentIds } },
    select: {
      documentId: true,
      reviewStatus: true,
      vendorName: true,
      documentNumber: true,
      documentDate: true,
      currency: true,
      totalCents: true,
    },
  });
  for (const row of found) {
    summaries.set(row.documentId, {
      status: row.reviewStatus,
      vendorName: row.vendorName,
      documentNumber: row.documentNumber,
      documentDate: row.documentDate,
      currency: row.currency,
      totalCents: row.totalCents === null ? null : Number(row.totalCents),
    });
  }
  return summaries;
}
