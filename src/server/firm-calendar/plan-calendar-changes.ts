import type { CalendarPlan, DesiredEvent, EventLinkRow, ListedEvent } from "./calendar-types";
import { eventKey } from "./event-key";

// What to do so the calendar matches the wanted events. Pure: it only compares.
// - wanted, no event listed and no link row: create. Wanted with a link row whose event is not listed: send it again to that event (the list is
//   not proof the event is gone; a PATCH that finds it gone (404) creates it, see applyCalendarChanges). Wanted, with a link row whose event is
//   listed: send again when the hash changed. Wanted, found by its tag but with no link row
//   (a restore emptied the table): take the event over and send it once, so no copy is made.
// - Two events of ours for one source: the linked one stays if it is listed, else the first listed; the others go.
// - Not wanted any more (done, removed, out of the window): the link row goes; the event goes only when it is listed with our tag. A linked event
//   that is not listed is never deleted blind (the link is just dropped).
// Only events with a link row or our tag appear here, so an event Oakportal did not create is never in a plan.
export function planCalendarChanges(desired: DesiredEvent[], links: EventLinkRow[], listed: ListedEvent[]): CalendarPlan {
  const plan: CalendarPlan = { creates: [], updates: [], deletes: [], dropLinks: [] };
  const linkByKey = new Map(links.map((link) => [eventKey(link.kind, link.sourceId), link]));
  const listedByKey = new Map<string, string[]>();
  for (const event of listed) {
    const key = eventKey(event.kind, event.sourceId);
    listedByKey.set(key, [...(listedByKey.get(key) ?? []), event.eventId]);
  }
  const wanted = new Set(desired.map((event) => event.key));
  const removed = new Set<string>();
  const remove = (eventId: string) => {
    if (removed.has(eventId)) return;
    removed.add(eventId);
    plan.deletes.push({ eventId });
  };

  for (const event of desired) {
    const link = linkByKey.get(event.key);
    const found = listedByKey.get(event.key) ?? [];
    // What Outlook lists wins over the link row. A linked event that is not listed is sent again to its own id, never created blind.
    const listedKeep = link && found.includes(link.eventId) ? link.eventId : found[0];
    const keep = listedKeep ?? link?.eventId;
    for (const eventId of found) if (eventId !== keep) remove(eventId);
    if (keep === undefined) plan.creates.push(event);
    else if (listedKeep === undefined || !link || link.eventId !== keep || link.contentHash !== event.hash) plan.updates.push({ desired: event, eventId: keep });
  }
  for (const link of links) {
    const key = eventKey(link.kind, link.sourceId);
    if (wanted.has(key)) continue;
    plan.dropLinks.push({ kind: link.kind, sourceId: link.sourceId });
  }
  for (const event of listed) if (!wanted.has(eventKey(event.kind, event.sourceId))) remove(event.eventId);
  return plan;
}
