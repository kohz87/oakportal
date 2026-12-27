import { FIELD_DATE_PATTERNS } from "@/lib/templates/field-look/date-patterns";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";

// Only a whole date tells which day it is.
const WHOLE = FIELD_DATE_PATTERNS.filter((pattern) => /d/.test(pattern) && /M/.test(pattern) && /y/.test(pattern));

// True when a page shows this day (YYYY-MM-DD), written in any of the ways a field can print a date. "1 Dec 2026" is no part of "11 Dec 2026".
export function showsDate(html: string, day: string): boolean {
  const text = html.replace(/<[^>]*>/g, "").replace(/(&nbsp;|\s)+/g, " ");
  return WHOLE.some((pattern) => {
    const written = formatPatternDate(day, pattern);
    return written !== undefined && new RegExp("(?<!\\d)" + written.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!\\d)", "i").test(text);
  });
}
