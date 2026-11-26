import { dateText } from "@/lib/labels/date-text";

// Batch-wide values the engagement letter reads. They are stored on the generation batch, so a letter re-rendered
// after an edit picks up the new dates.
export function agreementMasterValues(input: { agreementDate: string; effectiveDate: string | null; termMonths: number }): Record<string, string> {
  return {
    "agreement.date": dateText(new Date(input.agreementDate + "T00:00:00Z")),
    "agreement.effectiveDate": input.effectiveDate ? dateText(new Date(input.effectiveDate + "T00:00:00Z")) : "",
    "agreement.termMonths": String(input.termMonths),
  };
}
