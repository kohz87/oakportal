import type { CalendarCounts, CalendarTarget, DesiredEvent, EventLinkRow, LinkStore } from "./calendar-types";
import { applyCalendarChanges } from "./apply-calendar-changes";
import { listOwnEvents } from "./list-own-events";
import { planCalendarChanges } from "./plan-calendar-changes";

// One pass over one calendar: read our events by their tag, compare with the wanted events and the link rows, and make the difference.
// When nothing differs it makes no call beyond the one read, so a second run changes nothing. The counts go into the object passed in, so a
// pass that stops half-way still reports what it did. With nothing wanted and no links it removes every event of this workspace (used to
// clear the old calendar when the calendar changes).
export async function reconcileFirmCalendar(target: CalendarTarget, desired: DesiredEvent[], links: EventLinkRow[], store: LinkStore, counts: CalendarCounts): Promise<void> {
  const listed = await listOwnEvents(target);
  await applyCalendarChanges(target, planCalendarChanges(desired, links, listed), store, counts);
}
