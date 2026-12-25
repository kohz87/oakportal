import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { POSTPAID_SCHEDULE_ENTRY_KEY, POSTPAID_TRIGGER_OBLIGATIONS } from "../billing-constants";
import { isPostpaidTrigger } from "../postpaid/is-postpaid-trigger";
import { postpaidGenerationKey } from "../postpaid/postpaid-generation-key";
import { postpaidPeriodKey } from "../postpaid/postpaid-period-key";
import { billedFilingKey } from "./billed-filing-key";
import { claimFiling } from "./claim-filing";
import { earliestFilingPerYear } from "./earliest-filing-per-year";
import { endedServiceFilingsFrom } from "./ended-service-filings-from";
import { loadBilledFilings } from "./load-billed-filings";
import { loadCompletedFilings } from "./load-filings-by-rule";

// One entry per postpaid fee line per year of assessment, raised the day its trigger filing was completed. A
// tiered line starts at zero until a quantity is entered. Services not requiring billing and included lines make nothing.
// One filing (company, trigger, year) is billed by one service: whichever has a bill for it already, whatever its state now, else an active one before an
// ended one, else the one that started last. So ending, pausing or archiving a service never lets another bill the same filing again.
// An ended service still earns the fee of a filing made up to its end date (which can lie ahead: ending one with a future date sets it to ended at once), from
// the day endedServiceFilingsFrom gives.
// Idempotent through the unique key. Call lockPostpaidBilling first.
export async function generatePostpaidOccurrences(tx: ScopedTx, ctx: Ctx, window: { from: string; to: string }): Promise<number> {
  const endedFrom = await endedServiceFilingsFrom(tx, ctx);
  const services = await tx.clientService.findMany({
    where: { deletedAt: null, company: { deletedAt: null }, status: { in: ["ACTIVE", "ENDED"] }, billingDisposition: { not: "NOT_REQUIRED" } },
    select: { id: true, companyId: true, status: true, startDate: true, endDate: true, engagementStartYearOfAssessment: true },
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
  const billed = await loadBilledFilings(tx);
  const ended = (line: { clientServiceId: string }) => serviceById.get(line.clientServiceId)!.status === "ENDED";
  const startOf = (line: { clientServiceId: string }) => serviceById.get(line.clientServiceId)!.startDate.getTime();
  lines.sort((a, b) => Number(ended(a)) - Number(ended(b)) || startOf(b) - startOf(a) || a.clientServiceId.localeCompare(b.clientServiceId));
  for (const line of lines) {
    if (!isPostpaidTrigger(line.postpaidTrigger)) continue;
    const service = serviceById.get(line.clientServiceId)!;
    for (const [year, filedOn] of earliestFilingPerYear(filings, line.postpaidTrigger, service)) {
      if (ended(line) && (filedOn < endedFrom || service.endDate === null || filedOn > storedDayKey(service.endDate))) continue;
      if (filedOn < window.from || filedOn > window.to) continue;
      if (!claimFiling(billed, billedFilingKey(service.companyId, line.postpaidTrigger, postpaidPeriodKey(year)), line.clientServiceId)) continue;
      const amount = line.tieredPricing == null ? line.amountCents : BigInt(0);
      rows.push({
        workspaceId: ctx.workspaceId,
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
