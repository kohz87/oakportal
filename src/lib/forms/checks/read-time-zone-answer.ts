// Reads a stored time answer into its time and zone. Accepts Oakcloud's object { time, timezone } or the joined text "14:30 Asia/Singapore"
// (split at the last space). The time is kept as text, so a wrong earlier value can still be shown. Anything else reads as blank.
import { DEFAULT_TIMEZONE } from "@/lib/forms/validation/timezone-values";

export function readTimeZoneAnswer(value: unknown, defaultZone: string = DEFAULT_TIMEZONE): { time: string; zone: string } {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const { time, timezone } = value as Record<string, unknown>;
    const zone = typeof timezone === "string" && timezone.trim() !== "" ? timezone.trim() : defaultZone;
    return { time: typeof time === "string" ? time.trim() : "", zone };
  }
  if (typeof value !== "string") return { time: "", zone: defaultZone };
  const text = value.trim();
  const at = text.lastIndexOf(" ");
  if (at === -1) return { time: text, zone: defaultZone };
  return { time: text.slice(0, at).trim(), zone: text.slice(at + 1).trim() || defaultZone };
}
