import type { BackupFrequency, BackupTime } from "./backup-schedule-types";

// Daily runs every day; weekly runs on Sundays. Both at the given Singapore time.
export function scheduleToCron(frequency: BackupFrequency, time: BackupTime): string {
  const day = frequency === "WEEKLY" ? "0" : "*";
  return time.minute + " " + time.hour + " * * " + day;
}
