import type { FakeGraph } from "./create-fake-graph";
import { calendarOfPath } from "./calendar-of-path";
import { eventInCalendar } from "./event-in-calendar";
import { graphErrorReply } from "./graph-error-reply";

/** An event a mailbox holds. tag is the value of Oakportal's single-value extended property, or null for somebody else's event. */
export interface HeldEvent {
  id: string;
  subject?: string;
  tag: string | null;
  /** The calendar that holds it. Left out, the event shows in every calendar of the mailbox. */
  calendarId?: string;
}

export interface FakeCalendarState {
  calendars: { id: string; name: string }[];
  events: HeldEvent[];
}

// Ids come from one counter for the whole test file, so a calendar or event made behind a later fake never reuses an earlier id.
let next = 1;

const CALENDARS = "/users/:mb/calendars";
const EVENTS = CALENDARS + "/:cal/events";

// Makes the fake Graph behave like one mailbox's calendars: list, create, list the events of a calendar (the tagged ones that match the
// $filter, with the tag value when $expand asks for it), create, change and delete an event. A missing event answers 404. The state is plain data a test can read or change.
export function scriptFakeCalendar(fake: FakeGraph, tagPropertyId: string, state: FakeCalendarState): void {
  fake.on("GET", CALENDARS, () => ({ json: { value: state.calendars } }));
  fake.on("POST", CALENDARS, (request) => {
    const calendar = { id: "cal-new-" + next++, name: (request.body as { name: string }).name };
    state.calendars.push(calendar);
    return { status: 201, json: { id: calendar.id, name: calendar.name } };
  });
  fake.on("GET", EVENTS, (request) => {
    // Honours the query as Graph answers it (the request itself is recorded, so a test can pin $filter and $expand): $filter keeps the events whose
    // tag starts with the prefix of its startswith(ep/value,'...'), and the tag value is sent only when $expand names the property.
    const filter = request.query.get("$filter") ?? "";
    const prefix = /startswith\(ep\/value,\s*'((?:[^']|'')*)'\)/i.exec(filter)?.[1]?.replace(/''/g, "'");
    const expanded = (request.query.get("$expand") ?? "").toLowerCase().includes(tagPropertyId.toLowerCase());
    const shown = state.events.filter((e) => e.tag !== null && eventInCalendar(e, request.path) && (prefix === undefined || e.tag.toLowerCase().startsWith(prefix.toLowerCase())));
    return { json: { value: shown.map((e) => (expanded ? { id: e.id, singleValueExtendedProperties: [{ id: tagPropertyId, value: e.tag }] } : { id: e.id })) } };
  });
  fake.on("POST", EVENTS, (request) => {
    const body = request.body as { subject: string; singleValueExtendedProperties?: { value: string }[] };
    const event = { id: "ev-new-" + next++, subject: body.subject, tag: body.singleValueExtendedProperties?.[0]?.value ?? null, calendarId: calendarOfPath(request.path) };
    state.events.push(event);
    return { status: 201, json: { id: event.id } };
  });
  fake.on("PATCH", EVENTS + "/:ev", (request) => {
    const event = state.events.find((e) => request.path.endsWith("/" + e.id) && eventInCalendar(e, request.path));
    if (!event) return graphErrorReply(404, "ErrorItemNotFound");
    event.subject = (request.body as { subject: string }).subject;
    return { json: { id: event.id } };
  });
  fake.on("DELETE", EVENTS + "/:ev", (request) => {
    const index = state.events.findIndex((e) => request.path.endsWith("/" + e.id) && eventInCalendar(e, request.path));
    if (index < 0) return graphErrorReply(404, "ErrorItemNotFound");
    state.events.splice(index, 1);
    return { status: 204 };
  });
}
