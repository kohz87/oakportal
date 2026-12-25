import { cronToSchedule } from "@/lib/backup/schedule/cron-to-schedule";
import { countNoun } from "@/lib/labels/count-noun";
import { formatDateTime } from "@/lib/time/format";
import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import type { SystemNotice } from "./build-system-notices";

export interface BackupState {
  schedule: { isEnabled: boolean; cronPattern: string; nextRunAt: Date | null; lastError: string | null } | null;
  // When the newest finished backup that still exists was made.
  lastGoodAt: Date | null;
  // How many files that backup had to leave out, and when the newest backup with every file was made.
  leftOut: number;
  lastWholeAt: Date | null;
  now: Date;
  // The backup page itself shows the notice, so it must not send people there.
  onBackupPage?: boolean;
}

// Room for a long backup and one more try before the notice comes.
const GRACE_MS = 2 * HOUR_MS;

// The backup notices. At most one about the schedule: backups are off, there is no good backup, or the last good one is older than the
// schedule expects. And one when the last backup had to leave files out.
export function buildBackupNotices({ schedule, lastGoodAt, leftOut, lastWholeAt, now, onBackupPage = false }: BackupState): SystemNotice[] {
  const chooseHow = onBackupPage ? "Choose how often below." : "Choose how often in Setup, Backup and restore.";
  const theList = onBackupPage ? "The list below" : "The list in Setup, Backup and restore";
  const notices: SystemNotice[] = [];
  const add = (id: SystemNotice["id"], title: string, text: string) => notices.push({ id, title, text });
  if (!schedule?.isEnabled) {
    if (lastGoodAt) add("backups", "Backups are not scheduled", "Nothing is backed up on its own. The last good backup is from " + formatDateTime(lastGoodAt) + ". " + chooseHow);
    else add("backups", "This workspace is not backed up", "There is no backup and none is scheduled. " + chooseHow);
  } else if (!lastGoodAt) {
    const next = schedule.nextRunAt ? " The next try is at " + formatDateTime(schedule.nextRunAt) + "." : "";
    add("backups", "There is no good backup yet", "No backup of this workspace has finished." + next + " You can also press Back up now" + (onBackupPage ? "." : " in Setup, Backup and restore."));
  } else {
    const isWeekly = cronToSchedule(schedule.cronPattern)?.frequency === "WEEKLY";
    if (now.getTime() - lastGoodAt.getTime() > (isWeekly ? 7 * DAY_MS : DAY_MS) + GRACE_MS) {
      const isWaiting = schedule.nextRunAt !== null && schedule.nextRunAt > now;
      const why = schedule.lastError
        ? theList + " says what went wrong."
        : schedule.nextRunAt ? (isWaiting ? "The next one is due on " : "The one due on ") + formatDateTime(schedule.nextRunAt) + (isWaiting ? "." : " has not been made.") : "";
      add("backups", "The last good backup is old", ("It is from " + formatDateTime(lastGoodAt) + ", but one should be made every " + (isWeekly ? "week" : "day") + ". " + why).trim());
    }
  }
  if (lastGoodAt && leftOut > 0) {
    const whole = lastWholeAt ? "The last backup with every file is from " + formatDateTime(lastWholeAt) + "." : "No backup has every file.";
    add("backup-files", "The last backup is not complete", countNoun(leftOut, "file") + (leftOut === 1 ? " was" : " were") + " missing or damaged on disk and could not be backed up. " + theList + " says more. " + whole);
  }
  return notices;
}
