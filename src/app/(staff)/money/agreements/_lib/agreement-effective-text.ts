import { dateText } from "@/lib/labels/date-text";
import type { AgreementView } from "@/server/agreements/to-agreement-view";

// The agreement's effective date as the page shows it, everywhere. The date set on the agreement wins; without one it is
// the day the agreement was activated, and until then "On signing".
export function agreementEffectiveText(view: Pick<AgreementView, "effectiveDate" | "activatedAt">): string {
  const day = view.effectiveDate ?? view.activatedAt;
  return day ? dateText(day) : "On signing";
}
