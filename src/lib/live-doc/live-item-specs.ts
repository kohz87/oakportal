import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { LiveState } from "./live-state-schema";

// What a live document asks about each person of its lists, by the fields made in its template (LiveState.itemFields), as the questions asked once are given (live-field-specs.ts).
export function liveItemSpecs({ itemFields = {} }: LiveState): FieldSpec[] {
  return Object.entries(itemFields).flatMap(([key, { label, type }]) => (type ? [{ key, label, type, choices: [], source: "set" as const }] : []));
}
