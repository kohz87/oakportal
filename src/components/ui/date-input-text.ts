import { formatDayKey } from "@/lib/time/format-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

// A day key as the text the date box shows ("1 Dec 2026"); anything that is not a real day key is shown as it is.
export function dateInputText(value: string): string {
  return isRealDayKey(value) ? formatDayKey(value) : value;
}
