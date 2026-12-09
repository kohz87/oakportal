export type CalendarSourceKindValue = "DEADLINE" | "TASK";

/** One thing that should be on the firm calendar: an open deadline or an open task with a due date. */
export interface CalendarEntry {
  kind: CalendarSourceKindValue;
  sourceId: string;
  /** The deadline's or task's own title. */
  title: string;
  /** None for a task without a company. */
  companyName: string | null;
  /** The due day, "YYYY-MM-DD" (Singapore). */
  dayKey: string;
  /** The person responsible, or null (shown as "Unassigned"). */
  responsible: string | null;
  /** The status in plain words. */
  statusText: string;
  /** The page in Oakportal; made absolute when APP_URL is set. */
  link: string;
}

/** What goes to Graph for one event (create and update). No ID numbers, amounts or client personal data. */
export interface EventPayload {
  subject: string;
  body: { contentType: "text"; content: string };
  isAllDay: true;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  showAs: "free";
  isReminderOn: false;
}

/** The wanted event of one entry, with the hash that says whether the event in Outlook still matches. */
export interface DesiredEvent {
  key: string;
  kind: CalendarSourceKindValue;
  sourceId: string;
  payload: EventPayload;
  hash: string;
}

/** What CalendarEventLink holds for one event. */
export interface EventLinkRow {
  kind: CalendarSourceKindValue;
  sourceId: string;
  eventId: string;
  contentHash: string;
}

/** Where a run works: the Graph token, the shared mailbox, the calendar, and the workspace whose tag marks our events. */
export interface CalendarTarget {
  token: string;
  mailbox: string;
  calendarId: string;
  workspaceId: string;
}

/** An event Oakportal made, as found in the calendar by its tag. */
export interface ListedEvent {
  eventId: string;
  kind: CalendarSourceKindValue;
  sourceId: string;
}

export interface CalendarPlan {
  creates: DesiredEvent[];
  /** Events to send again: the hash changed, or the event was found by its tag with no link row (then eventId is its id and the link is added). */
  updates: { desired: DesiredEvent; eventId: string }[];
  /** Events of ours to remove, and the link rows to drop with them. */
  deletes: { eventId: string }[];
  dropLinks: { kind: CalendarSourceKindValue; sourceId: string }[];
}

export interface CalendarCounts {
  created: number;
  updated: number;
  deleted: number;
  failed: number;
}

/** Where the link rows are kept. The tests use a list in memory. */
export interface LinkStore {
  save(kind: CalendarSourceKindValue, sourceId: string, eventId: string, contentHash: string): Promise<void>;
  drop(kind: CalendarSourceKindValue, sourceId: string): Promise<void>;
}
