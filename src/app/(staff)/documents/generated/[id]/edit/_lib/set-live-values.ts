import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { setField } from "@/lib/live-doc/set-field";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { PickedValue } from "@/server/generation/live/pick-live-answer";

export type LiveValues = Readonly<Record<string, PickedValue>>;

// The document's values with these changed, by this person, now. person is set when they are the details of one listed person.
export function setLiveValues(state: LiveState, values: LiveValues, person: FieldAttrs["person"], byId: string | null): LiveState {
  const at = new Date().toISOString();
  return Object.entries(values).reduce((next, [key, value]) => setField(next, { key, person }, { ...value, at, byId }), state);
}
