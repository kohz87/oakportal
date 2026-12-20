// A listed time zone name in plain words: "Asia/Kuala_Lumpur" is "Kuala Lumpur", "America/New_York" is "New York", "UTC" stays
// "UTC". A name that is not on the list is shown as stored.
import { TIMEZONE_VALUES } from "@/lib/forms/validation/timezone-values";

export function timeZoneLabel(zone: string): string {
  if (!TIMEZONE_VALUES.includes(zone)) return zone;
  return (zone.split("/").pop() ?? zone).replace(/_/g, " ");
}
