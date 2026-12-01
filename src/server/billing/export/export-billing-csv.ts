import type { Ctx } from "@/lib/ctx/types";
import { formatDayKey } from "@/lib/time/format-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { listBillingOccurrences } from "../list/list-billing-occurrences";
import { buildBillingCsv, type BillingCsvRow } from "../csv/build-billing-csv";
import { centsToAmountText } from "../cents-to-amount-text";
import { occurrenceStatusLabel } from "../timing/occurrence-status-label";
import { BILLING_STATUS_TABS, type BillingStatusTab } from "../billing-constants";
import type { OccurrenceFilter } from "../billing-types";

export const EXPORT_LIMIT = 10_000;

// The current view as CSV: the same filters and status tab as the screen, no paging.
export async function exportBillingCsv(
  ctx: Ctx,
  filter: OccurrenceFilter,
): Promise<{ filename: string; body: string; rowCount: number }> {
  const { items } = await listBillingOccurrences(ctx, filter, { limit: EXPORT_LIMIT });
  const rows: BillingCsvRow[] = items.map((item) => ({
    company: item.companyName,
    service: item.serviceName,
    feeLine: item.feeDescription,
    period: item.billingPeriodKey,
    expectedDate: formatDayKey(item.expectedDate),
    amount: centsToAmountText(BigInt(item.amountCents)),
    currency: item.currency,
    status: occurrenceStatusLabel(item),
    statusCode: item.status,
    billedDate: formatDayKey(item.billedDate),
    invoiceReference: item.externalReference ?? "",
  }));
  const tab: BillingStatusTab = filter.tab && (BILLING_STATUS_TABS as readonly string[]).includes(filter.tab) ? filter.tab : "open";
  const stamp = singaporeDayKey(new Date());
  return { filename: "billing-" + tab + "-" + stamp + ".csv", body: buildBillingCsv(rows), rowCount: rows.length };
}
