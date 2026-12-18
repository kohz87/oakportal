import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { clampDay } from "./clamp-day";

// The day the calendar opens on, and keeps focus on: the typed or picked day when it is a real day key from year 1000 to 9999,
// else today. Either way it is kept inside min and max.
export function calendarStartDay(value: string, today: string, min?: string, max?: string): string {
  const readable = isRealDayKey(value) && Number(value.slice(0, 4)) >= 1000;
  return clampDay(readable ? value : today, min, max);
}
