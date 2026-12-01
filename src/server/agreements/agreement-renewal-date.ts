import { addMonthsToDayKey } from "@/server/billing/schedule/add-months";

// The day an agreement's term runs out: its effective date plus the term in months. Null until it has an effective date.
export function agreementRenewalDate(effectiveDate: string | null, termMonths: number): string | null {
  return effectiveDate ? addMonthsToDayKey(effectiveDate, termMonths) : null;
}
