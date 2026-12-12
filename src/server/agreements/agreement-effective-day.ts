import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";

// With no effective date entered, the agreement took effect the Singapore day it was activated.
export function agreementEffectiveDay(agreement: { effectiveDate: Date | null; activatedAt: Date | null }): string | null {
  if (agreement.effectiveDate !== null) return storedDayKey(agreement.effectiveDate);
  if (agreement.activatedAt !== null) return singaporeDayKey(agreement.activatedAt);
  return null;
}
