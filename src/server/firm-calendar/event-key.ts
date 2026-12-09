import type { CalendarSourceKindValue } from "./calendar-types";

// The tag value and the map key of one source: "DEADLINE:<id>" or "TASK:<id>".
export function eventKey(kind: CalendarSourceKindValue, sourceId: string): string {
  return kind + ":" + sourceId;
}
