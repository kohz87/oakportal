import type { Prisma } from "@/generated/prisma/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { POSTPAID_SCHEDULE_ENTRY_KEY, POSTPAID_TRIGGER_OBLIGATIONS } from "../billing-constants";
import { isPostpaidTrigger } from "../postpaid/is-postpaid-trigger";
import { postpaidGenerationKey } from "../postpaid/postpaid-generation-key";
import { postpaidPeriodKey } from "../postpaid/postpaid-period-key";
import { earliestFilingPerYear } from "./earliest-filing-per-year";
import { loadCompletedFilings } from "./load-filings-by-rule";

// One entry per postpaid fee line per year of assessment, raised the day its trigger filing was completed. A
// tiered line starts at zero until a quantity is entered. Services not requiring billing and included lines make nothing.
// Idempotent through the unique key.
export async function generatePostpaidOccurrences(tx: ScopedTx, workspaceId: string, window: { from: string; to: string }): Promise<number> {
  const services = await tx.clientService.findMany({
    where: { deletedAt: null, company: { deletedAt: null }, status: "ACTIVE", billingDisposition: { not: "NOT_REQUIRED" } },
    select: { id: true, companyId: true, startDate: true, engagementStartYearOfAssessment: true },
  });
  if (services.length === 0) return 0;
  const serviceById = new Map(services.map((service) => [service.id, service]));
  const lines = await tx.clientServiceFeeLine.findMany({
    where: { clientServiceId: { in: [...serviceById.keys()] }, isActive: true, isIncluded: false, deletedAt: null, billingTiming: "POSTPAID" },
    select: { id: true, clientServiceId: true, amountCents: true, currency: true, postpaidTrigger: true, tieredPricing: true },
  });
  const codes = [...new Set(Object.values(POSTPAID_TRIGGER_OBLIGATIONS).flat())];
  const filings = await loadCompletedFilings(tx, codes);
  const rows: Prisma.BillingOccurrenceCreateManyInput[] = [];
  for (const line of lines) {
    if (!isPostpaidTrigger(line.postpaidTrigger)) continue;
    const service = serviceById.get(line.clientServiceId)!;
    for (const [year, filedOn] of earliestFilingPerYear(filings, line.postpaidTrigger, service)) {
      if (filedOn < window.from || filedOn > window.to) continue;
      const amount = line.tieredPricing == null ? line.amountCents : BigInt(0);
      rows.push({
        workspaceId,
        companyId: service.companyId,
        clientServiceId: line.clientServiceId,
        feeLineId: line.id,
        billingPeriodKey: postpaidPeriodKey(year),
        scheduleEntryKey: POSTPAID_SCHEDULE_ENTRY_KEY,
        generationKey: postpaidGenerationKey(line.id),
        calculatedExpectedDate: dayKeyToDbDate(filedOn),
        operativeExpectedDate: dayKeyToDbDate(filedOn),
        baseAmountCents: amount,
        baseCurrency: line.currency,
        operativeAmountCents: amount,
        operativeCurrency: line.currency,
        status: "OPEN",
      });
    }
  }
  if (rows.length === 0) return 0;
  const result = await tx.billingOccurrence.createMany({ data: rows, skipDuplicates: true });
  return result.count;
}
