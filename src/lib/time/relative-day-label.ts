import { daysBetween } from "./days-between";
import { MONTHS } from "./format-constants";
import { singaporeParts } from "./singapore-parts";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEK = 7;

// The mockup's short day label for a moment within a week of now: "Today", "Yesterday", "Tomorrow", otherwise
// "Thu 26 Nov". Returns null when the day is more than a week away (callers then show the absolute date).
export function relativeDayLabel(d: Date, now: Date = new Date()): string | null {
  const diff = daysBetween(now, d);
  if (Math.abs(diff) > WEEK) return null;
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  if (diff === 1) return "Tomorrow";
  const p = singaporeParts(d);
  const weekday = WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${weekday} ${p.day} ${MONTHS[p.month - 1]}`;
}
