// Settings of the firm calendar (Phase 9.4). Deadlines and task due dates go one way, from Oakportal to one calendar of the shared mailbox.

/** Open deadlines and tasks due from today to this many days ahead (both days included) are on the calendar. */
export const CALENDAR_WINDOW_DAYS = 180;

// The zone of every event. The page lists Asia/Singapore among the zones the calendar API supports.
// https://learn.microsoft.com/en-us/graph/api/resources/datetimetimezone
export const CALENDAR_TIME_ZONE = "Asia/Singapore";

// The tag on every event Oakportal creates: a single-value extended property in our own namespace, holding "<workspaceId>:<KIND>:<source id>" (see eventTag).
// The "String {GUID} Name <name>" id is the named-property form the documentation prefers.
// https://learn.microsoft.com/en-us/graph/api/resources/extended-properties-overview
// https://learn.microsoft.com/en-us/graph/api/singlevaluelegacyextendedproperty-post-singlevalueextendedproperties
export const SOURCE_PROPERTY_ID = "String {8f3b6a52-4e0c-4f1d-9c71-5d2a7b9e31c4} Name OakportalSource";

// Part of every content hash: change it when the wording of an event changes and every event is sent again once.
export const EVENT_FORMAT_VERSION = "1";

/** A page of the calendar's events is this big (the nextLink gives the rest). */
export const EVENTS_PAGE_SIZE = 100;

/** What the background job may do as the system: it runs the same service as the button, which needs this one permission. */
export const FIRM_CALENDAR_GRANTS: readonly string[] = ["connectors:update"];

/** The code of the GraphError thrown when the calendar's events come back without our tag, so nothing is created or deleted on a guess. */
export const TAG_NOT_RETURNED = "TagNotReturned";
