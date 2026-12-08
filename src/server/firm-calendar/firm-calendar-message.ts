import type { FirmCalendarSyncResult } from "./firm-calendar-result";

// A short line for the button and the job log: counts only, never a title, a name or a token.
export function firmCalendarMessage(result: Omit<FirmCalendarSyncResult, "message">): string {
  const { created, updated, deleted, failed } = result;
  const changed = created + updated + deleted;
  const base = changed === 0 && !result.calendarCreated ? "The firm calendar is up to date." : "Firm calendar synced: " + created + " added, " + updated + " updated, " + deleted + " removed.";
  return (result.calendarCreated ? "Created the calendar. " : "") + base + (failed > 0 ? " " + failed + " could not be synced; the next run tries again." : "");
}
