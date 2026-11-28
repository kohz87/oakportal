import type { BackupFrequency, BackupTime } from "./backup-schedule-types";
import { DAY_MS } from "@/lib/time/ms-constants";

const SINGAPORE_OFFSET_MS = 8 * 60 * 60 * 1000;
const SEARCH_DAYS = 15;
const SUNDAY = 0;

// The first run time strictly after `after`, at the given Singapore wall-clock time. Weekly runs fall on Sundays.
export function nextBackupRun(frequency: BackupFrequency, time: BackupTime, after: Date): Date {
  const startLocal = Date.UTC(
    new Date(after.getTime() + SINGAPORE_OFFSET_MS).getUTCFullYear(),
    new Date(after.getTime() + SINGAPORE_OFFSET_MS).getUTCMonth(),
    new Date(after.getTime() + SINGAPORE_OFFSET_MS).getUTCDate(),
    time.hour,
    time.minute,
  );
  for (let day = 0; day <= SEARCH_DAYS; day++) {
    const candidateLocal = startLocal + day * DAY_MS;
    const runAt = candidateLocal - SINGAPORE_OFFSET_MS;
    if (runAt <= after.getTime()) continue;
    if (frequency === "WEEKLY" && new Date(candidateLocal).getUTCDay() !== SUNDAY) continue;
    return new Date(runAt);
  }
  throw new Error("No backup run found in the next two weeks.");
}
