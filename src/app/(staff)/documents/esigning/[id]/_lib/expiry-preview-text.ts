import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { DAY_MS } from "@/lib/time/ms-constants";

// What the chosen expiry would be, under the choices of the schedule dialog. A day count keeps the time of day of the current
// expiry (of now when there is none); only a picked date ends at 23:59. Nothing to say when the expiry is kept.
export function expiryPreviewText(choice: "keep" | "7" | "14" | "30" | "date" | "never", current: Date | null, now: Date): string | null {
  if (choice === "keep") return null;
  if (choice === "never") return "Links will not expire.";
  if (choice === "date") return "Links stop at 23:59 Singapore time on that day.";
  return "New expiry: " + formatDateTimeSgt(new Date((current ?? now).getTime() + Number(choice) * DAY_MS));
}
