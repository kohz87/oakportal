import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { formatDayKey } from "@/lib/time/format-day-key";

const DAY_KEY = /(\p{L})?(?<![\d-])(\d{4}-\d{2}-\d{2})(?![\d-]|T\d)/gu;

// Score writes dates as 2025-04-30. In an answer they read as "30 Apr 2025", the way Oakportal shows dates everywhere else. A date
// that is stuck to a letter ("FY2025-04-30") gets a space before it. Text that only looks like a date (2025-13-45) is left as it is.
export function friendlyDates(text: string): string {
  return text.replace(DAY_KEY, (whole, letter: string | undefined, key: string) => {
    if (!isRealDayKey(key)) return whole;
    return (letter ? letter + " " : "") + formatDayKey(key);
  });
}
