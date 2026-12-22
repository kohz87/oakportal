import { dateText } from "@/lib/labels/date-text";

// A compliance date as ACRA is the source of truth. With an ACRA record, its real date ("31 Jul 2027") and nothing else; a null, "na" or impossible date reads "NIL".
// Without an ACRA record, our stored text is shown as it is.
export function acraFirstDateText(hasRecord: boolean, acraDate: string | null | undefined, storedText: string): string {
  if (!hasRecord) return storedText;
  const iso = (acraDate ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "NIL";
  const day = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== iso) return "NIL";
  return dateText(day);
}
