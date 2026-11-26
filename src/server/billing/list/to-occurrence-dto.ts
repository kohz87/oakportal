import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { deriveBillingTiming } from "../timing/derive-billing-timing";
import type { OccurrenceDto } from "../billing-types";
import type { OccurrenceRow } from "./occurrence-include";
import type { OccurrenceLookups } from "./load-occurrence-lookups";

// A plain row for the screens: day keys, numbers for cents, and the timing state for OPEN rows.
export function toOccurrenceDto(row: OccurrenceRow, lookups: OccurrenceLookups, todayDayKey: string): OccurrenceDto {
  const expectedDate = storedDayKey(row.operativeExpectedDate);
  const company = lookups.companies.get(row.companyId);
  const service = lookups.services.get(row.clientServiceId);
  const feeLine = lookups.feeLines.get(row.feeLineId);
  return {
    id: row.id,
    companyId: row.companyId,
    companyName: company?.name ?? "",
    clientServiceId: row.clientServiceId,
    serviceName: service?.serviceName ?? "",
    familyName: service?.familyName ?? "",
    feeLineId: row.feeLineId,
    feeDescription: feeLine?.description ?? "",
    timing: feeLine?.billingTiming ?? "PREPAID",
    billingPeriodKey: row.billingPeriodKey,
    status: row.status,
    expectedDate,
    calculatedDate: storedDayKey(row.calculatedExpectedDate),
    dateOverridden: row.dateOverridden,
    dateOverrideReason: row.dateOverrideReason,
    timingState: deriveBillingTiming(row.status, expectedDate, todayDayKey),
    amountCents: Number(row.operativeAmountCents),
    currency: row.operativeCurrency,
    quantity: row.quantity == null ? null : row.quantity.toString(),
    isTiered: feeLine?.tieredPricing != null,
    billedDate: row.billedDate ? storedDayKey(row.billedDate) : null,
    externalReference: row.externalReference,
    waiverReason: row.waiverReason,
    updatedAt: row.updatedAt.toISOString(),
  };
}
