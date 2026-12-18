import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { clampDay } from "./clamp-day";
import { shiftDayMonths } from "./shift-day-months";

// Where focus goes when a key is pressed on a calendar day: arrows move a day or a week, Home and End go to the week's Sunday and
// Saturday, PageUp and PageDown move a month (Shift for a year). The result stays inside the bounds. Any other key gives null.
export function moveCalendarDay(
  day: string,
  key: string,
  shift: boolean,
  bounds: { min?: string; max?: string },
): string | null {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  let next: string;
  if (key === "ArrowLeft") next = shiftDayKey(day, -1);
  else if (key === "ArrowRight") next = shiftDayKey(day, 1);
  else if (key === "ArrowUp") next = shiftDayKey(day, -7);
  else if (key === "ArrowDown") next = shiftDayKey(day, 7);
  else if (key === "Home") next = shiftDayKey(day, -weekday);
  else if (key === "End") next = shiftDayKey(day, 6 - weekday);
  else if (key === "PageUp") next = shiftDayMonths(day, shift ? -12 : -1);
  else if (key === "PageDown") next = shiftDayMonths(day, shift ? 12 : 1);
  else return null;
  return clampDay(next, bounds.min, bounds.max);
}
