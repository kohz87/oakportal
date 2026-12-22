import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { formatTimeText } from "@/lib/time/format-time-text";
import type { FieldType } from "./field-spec";

// The printed form of a typed value. A date prints as "1 Dec 2026" with its ISO date; a time as "2:30 pm"; an amount with thousands
// separators and two decimals (no symbol added, a typed "S$" kept); a fee the same, always with its "S$"; a number as typed, so a year or a postal code is never split,
// unless group says it is a count; yes or no as "Yes" or "No".
// Anything that does not parse prints as typed, so this never throws and old values keep printing.
export function formatFieldValue(value: string, type: FieldType, options: { group?: boolean } = {}): { text: string; iso?: string } {
  const typed = value.trim();
  if (!typed) return { text: "" };
  // Digits grouped in threes from the right, on the string itself, so long numbers keep every digit.
  const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (type === "date") {
    const iso = isoFromText(typed);
    if (!iso) return { text: value };
    return { text: formatPatternDate(iso) ?? value, iso };
  }
  if (type === "time") return { text: formatTimeText(typed) };
  if (type === "currency" || type === "fee" || (type === "number" && options.group)) {
    const money = type !== "number";
    const prefix = type === "fee" || (money && /^S\$/i.test(typed)) ? "S$" : "";
    const body = typed.replace(/^S\$/i, "").replace(/,/g, "").trim();
    const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(body);
    if (!match) return { text: value };
    const decimals = match[3] ?? "";
    const shown = money ? decimals.padEnd(2, "0") : decimals;
    return { text: prefix + (match[1] ?? "") + group(match[2] ?? "") + (shown ? "." + shown : "") };
  }
  if (type === "boolean") {
    const word = typed.toLowerCase();
    if (word === "yes" || word === "true" || word === "1") return { text: "Yes" };
    if (word === "no" || word === "false" || word === "0") return { text: "No" };
  }
  return { text: value };
}
