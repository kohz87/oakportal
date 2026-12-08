/** What a calendar sync reports. ran is false when nothing was done (not set up, or another sync of the workspace is running). */
export interface FirmCalendarSyncResult {
  ran: boolean;
  created: number;
  updated: number;
  deleted: number;
  failed: number;
  calendarCreated: boolean;
  message: string;
}
