import { pad2 } from "@/lib/time/pad-2";

// Times of day from midnight every stepMinutes, as they read in a sentence: "12:00 am" to "11:45 pm" at the default 15 minutes.
export function timeOptions(stepMinutes = 15): string[] {
  const step = Math.max(1, Math.floor(stepMinutes));
  const options: string[] = [];
  for (let minute = 0; minute < 24 * 60; minute += step) {
    const hour = Math.floor(minute / 60);
    options.push((hour % 12 || 12) + ":" + pad2(minute % 60) + (hour < 12 ? " am" : " pm"));
  }
  return options;
}
