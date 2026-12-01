import { isRealDayKey } from "./is-real-day-key";
import { MONTH_NUMBERS } from "./month-names";
import { pad2 } from "./pad-2";

const ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const NUMERIC = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/;
const NAMED = /^(\d{1,2})(?:st|nd|rd|th)?[ ./-]?([a-z]+)\.?[ ./-]?(\d{4})$/;

// Reads a date a person typed and returns it as a "YYYY-MM-DD" day key, or null when it is not a real date.
// Day comes first: "1 Dec 2026", "01 December 2026", "1/12/2026" and "1-12-2026" all mean 1 December 2026. The year must
// have four digits, and "2026-12-01" is accepted too. Blank text gives null.
export function parseDateInput(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/,/g, "").replace(/\s+/g, " ");
  let year: number;
  let month: number;
  let day: number;
  const iso = ISO.exec(t);
  const numeric = NUMERIC.exec(t);
  const named = NAMED.exec(t);
  if (iso) {
    [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (numeric) {
    [day, month, year] = [Number(numeric[1]), Number(numeric[2]), Number(numeric[3])];
  } else if (named) {
    [day, month, year] = [Number(named[1]), MONTH_NUMBERS[named[2] ?? ""] ?? 0, Number(named[3])];
  } else {
    return null;
  }
  const key = String(year).padStart(4, "0") + "-" + pad2(month) + "-" + pad2(day);
  return isRealDayKey(key) ? key : null;
}
