// Joins a typed time and its zone into the stored answer text, "14:30 Asia/Singapore". A blank time gives blank text; a blank
// zone takes the default (Singapore).
import { DEFAULT_TIMEZONE } from "@/lib/forms/validation/timezone-values";

export function joinTimeZone(time: string, zone: string): string {
  const clock = time.trim();
  if (clock === "") return "";
  return clock + " " + (zone.trim() || DEFAULT_TIMEZONE);
}
