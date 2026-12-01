import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { formatPatternDate } from "./format-pattern-date";
import { isoFromText } from "./iso-from-text";
import { parsePersonAmount } from "./parse-person-amount";
import type { OakDocPersonFieldType } from "./person-field-types";

// What an answer prints: a number grouped ("12,500"), an amount as money ("S$1,234.00"), a date as "1 Dec 2026" (with the calendar date
// behind it, for the field's own date pattern). Text and anything that is not the kind asked for print as typed.
export function formatPersonAnswer(value: string, type: OakDocPersonFieldType): { text: string; iso?: string } {
  const typed = value.trim();
  if (typed === "") return { text: "" };
  const amount = type === "number" || type === "currency" ? parsePersonAmount(typed) : null;
  if (amount !== null && type === "currency") return { text: formatMoneyCents(Math.round(amount * 100)) };
  if (amount !== null) return { text: amount.toLocaleString("en-SG", { maximumFractionDigits: 6 }) };
  if (type === "date") {
    const iso = isoFromText(typed);
    return iso ? { text: formatPatternDate(iso) ?? typed, iso } : { text: typed };
  }
  return { text: typed };
}
