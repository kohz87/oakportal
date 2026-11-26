import type { BackupTime } from "./backup-schedule-types";

// "HH:MM" in 24-hour time, or null when the text is not a time of day.
export function parseTimeOfDay(text: string): BackupTime | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}
