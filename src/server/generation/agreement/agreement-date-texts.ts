import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { dateText } from "@/lib/labels/date-text";
import type { EffectiveDateSources } from "@/lib/templates/agreement/say-effective-date";

// The two days an agreement itself can give a document as its effective date, as they print; "" for one it does not have.
export function agreementDateTexts(row: { effectiveDate: Date | null; activatedAt: Date | null }): Omit<EffectiveDateSources, "typed"> {
  return { agreed: row.effectiveDate ? dateText(storedDayKey(row.effectiveDate)) : "", activated: row.activatedAt ? dateText(singaporeDayKey(row.activatedAt)) : "" };
}
