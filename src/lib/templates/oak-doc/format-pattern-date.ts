import { wordDatePattern } from "./word-date-pattern";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SUFFIXES: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
const DEFAULT_PATTERN = "d MMM yyyy";
const TOKENS = /yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|do|dd|d/g;

// A calendar date (YYYY-MM-DD) in a Word-style pattern: d, dd, do (3rd), ddd and dddd (Tue, Tuesday), M, MM, MMM, MMMM, yy, yyyy.
// A pattern with none of these falls back to "1 Dec 2026". Undefined when the date is not a real date.
export function formatPatternDate(iso: string, pattern = DEFAULT_PATTERN): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const name = MONTHS[month - 1];
  const real = new Date(Date.UTC(year, month - 1, day));
  if (!name || real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return undefined;
  const weekday = WEEKDAYS[real.getUTCDay()] ?? "";
  const teen = day % 100 >= 11 && day % 100 <= 13;
  const asked = wordDatePattern(pattern);
  const use = TOKENS.test(asked) ? asked : DEFAULT_PATTERN;
  TOKENS.lastIndex = 0;
  return use.replace(TOKENS, (token) => {
    switch (token) {
      case "yyyy": return String(year);
      case "yy": return String(year).slice(-2);
      case "MMMM": return name;
      case "MMM": return name.slice(0, 3);
      case "MM": return String(month).padStart(2, "0");
      case "M": return String(month);
      case "dddd": return weekday;
      case "ddd": return weekday.slice(0, 3);
      case "do": return day + (teen ? "th" : (SUFFIXES[day % 10] ?? "th"));
      case "dd": return String(day).padStart(2, "0");
      default: return String(day);
    }
  });
}
