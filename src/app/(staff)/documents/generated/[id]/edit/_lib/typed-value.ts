import type { PickedValue } from "@/server/generation/live/pick-live-answer";

// A value somebody typed in the document itself.
export function typedValue(value: string): PickedValue {
  return { value, source: "person", sourceNote: null, idKey: null };
}
