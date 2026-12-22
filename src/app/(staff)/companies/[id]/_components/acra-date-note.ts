import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { dateText } from "@/lib/labels/date-text";

// What to show beside a company's compliance date when the ACRA record's date differs from it: "ACRA has 15 Mar 2026". Nothing when ACRA has no real date
// ("na", blank), when the dates are the same, or when there is no ACRA record. The company's date is never changed by this; the sync only moves dates forward.
export function acraDateNote(ours: Date | string | null | undefined, acraIso: string | null | undefined): string {
  const iso = (acraIso ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const own = ours ? singaporeDayKey(ours instanceof Date ? ours : new Date(ours)) : "";
  return own === iso ? "" : "ACRA has " + dateText(new Date(iso + "T00:00:00Z"));
}
