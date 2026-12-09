import type { CalendarEntry, DesiredEvent } from "./calendar-types";
import { buildEventPayload } from "./build-event-payload";
import { eventContentHash } from "./event-content-hash";
import { eventKey } from "./event-key";

// An entry with its payload and hash.
export function toDesiredEvent(entry: CalendarEntry): DesiredEvent {
  const payload = buildEventPayload(entry);
  return { key: eventKey(entry.kind, entry.sourceId), kind: entry.kind, sourceId: entry.sourceId, payload, hash: eventContentHash(payload) };
}
