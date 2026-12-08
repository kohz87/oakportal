import { graphCollect } from "@/lib/graph/graph-collect";
import { GraphError } from "@/lib/graph/graph-error";
import { EVENTS_PAGE_SIZE, SOURCE_PROPERTY_ID, TAG_NOT_RETURNED } from "./calendar-constants";
import type { CalendarTarget, ListedEvent } from "./calendar-types";
import { calendarEventsPath } from "./calendar-events-path";
import { parseEventTag } from "./parse-event-tag";

interface RawEvent {
  id?: unknown;
  singleValueExtendedProperties?: { id?: unknown; value?: unknown }[];
}

// Every event in the calendar that carries this workspace's tag, with the source it stands for. Events without a valid tag of this workspace are
// dropped here, whatever Graph returned, so an event somebody else (or another workspace) put in the calendar is never changed or removed.
// The filter is the form Microsoft documents for a list of events (operators on the value: eq, ne, contains, startswith):
// https://learn.microsoft.com/en-us/graph/api/singlevaluelegacyextendedproperty-get  ("GET /users/{id|userPrincipalName}/events?$filter=singleValueExtendedProperties/Any(ep: ep/id eq '{id_value}' and ep/value eq '{property_value}')").
// That page documents $expand=singleValueExtendedProperties(...) only for a single event, so its use on a list is NOT confirmed. Nothing here has
// been run against a live mailbox yet (see "First live check" in docs/MICROSOFT-365-SETUP.md). So when events come back and none carries the
// property, this throws instead of returning an empty list: an empty list would make every event look missing and create it all again.
export async function listOwnEvents(target: CalendarTarget): Promise<ListedEvent[]> {
  const quoted = (text: string): string => "'" + text.replace(/'/g, "''") + "'";
  const filter = "singleValueExtendedProperties/Any(ep: ep/id eq " + quoted(SOURCE_PROPERTY_ID) + " and startswith(ep/value," + quoted(target.workspaceId + ":") + "))";
  const expand = "singleValueExtendedProperties($filter=id eq " + quoted(SOURCE_PROPERTY_ID) + ")";
  const path = calendarEventsPath(target.mailbox, target.calendarId) + "?$select=id&$top=" + EVENTS_PAGE_SIZE + "&$filter=" + encodeURIComponent(filter) + "&$expand=" + encodeURIComponent(expand);
  const { items } = await graphCollect<RawEvent>(target.token, path);
  const own: ListedEvent[] = [];
  let sawProperty = false;
  for (const item of items) {
    const property = (item.singleValueExtendedProperties ?? []).find((p) => typeof p.id === "string" && p.id.toLowerCase() === SOURCE_PROPERTY_ID.toLowerCase());
    if (property) sawProperty = true;
    if (typeof item.id !== "string" || item.id === "") continue;
    const tag = parseEventTag(property?.value, target.workspaceId);
    if (tag) own.push({ eventId: item.id, ...tag });
  }
  if (items.length > 0 && !sawProperty) {
    throw new GraphError(502, "Microsoft Graph returned events without the Oakportal tag.", TAG_NOT_RETURNED);
  }
  return own;
}
