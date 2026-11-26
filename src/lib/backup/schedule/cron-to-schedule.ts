import type { BackupFrequency, BackupTime } from "./backup-schedule-types";

export interface StoredSchedule extends BackupTime {
  frequency: BackupFrequency;
}

// The reverse of scheduleToCron for the two patterns this screen writes; anything else is null.
export function cronToSchedule(cron: string): StoredSchedule | null {
  const match = /^(\d{1,2}) (\d{1,2}) \* \* (\*|0)$/.exec(cron.trim());
  if (!match) return null;
  const minute = Number(match[1]);
  const hour = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { frequency: match[3] === "0" ? "WEEKLY" : "DAILY", hour, minute };
}
