import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { parseDateInput } from "@/lib/time/parse-date-input";
import { isTodayWord } from "./is-today-word";

const TWO_DIGIT_YEAR_TAIL = /(\D)(\d{2})$/;

// Reads a typed date for the date box: the shared rule (parseDateInput) first, then a two-digit year at the end ("1/12/26",
// "28sep25", "28 Sept 25") is made four digits in a 100-year window that ends 20 years after todayYear, so "1/6/85" is 1985 and
// "1/6/46" is 2046. "today", or "t" for short, is Singapore's today. Day first only; text that is not a real date gives null.
export function readDateInput(
  text: string,
  todayYear: number = Number(singaporeDayKey(new Date()).slice(0, 4)),
): string | null {
  const typed = text.trim();
  if (isTodayWord(typed)) return singaporeDayKey(new Date());
  const full = parseDateInput(typed);
  if (full) return full;
  const tail = TWO_DIGIT_YEAR_TAIL.exec(typed);
  if (!tail) return null;
  const end = todayYear + 20;
  let year = Math.floor(end / 100) * 100 + Number(tail[2]);
  if (year > end) year -= 100;
  return parseDateInput(typed.slice(0, typed.length - 2) + String(year));
}
