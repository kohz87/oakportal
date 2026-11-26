import { parseDateOnly } from "./parse-date-only";
import type { DateOnly } from "./types";

// Whole calendar days from one date to another (negative when "to" is earlier).
export function daysBetween(from: DateOnly, to: DateOnly): number {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  return Math.round((Date.UTC(end.year, end.month - 1, end.day) - Date.UTC(start.year, start.month - 1, start.day)) / 86400000);
}
