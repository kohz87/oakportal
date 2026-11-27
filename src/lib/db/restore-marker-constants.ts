// A marker older than this is stale (the restore crashed): the longest restore is one hour of transaction plus the safety backup.
export const RESTORE_MARKER_MAX_MS = 2 * 60 * 60 * 1000;
export const RESTORE_RUNNING_MESSAGE = "A restore is running in this workspace; try again in a few minutes";
