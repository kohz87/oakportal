import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";

// One question of the document screen: how many places in the text show it, and whether a section depends on it.
export type LiveQuestion = { key: string; places: number; decides: boolean };

// The questions the document needs with the sections it has now, in its own order. A value Oakportal read from a record is a question only
// while it is blank or decides a section; it can always be changed by clicking it in the text.
export function liveQuestions(live: LiveDocument): LiveQuestion[] {
  const { doc, state } = live;
  const places = new Map<string, number>();
  for (const node of listFieldNodes(doc)) {
    const { key, person } = node.attrs as FieldAttrs;
    if (!person) places.set(key, (places.get(key) ?? 0) + 1);
  }
  const rules = new Set(liveSectionNodes(live).flatMap(({ attrs: { rule, use } }) => (rule && use !== "required" ? [rule.field] : [])));
  return state.fieldOrder
    .map((key) => ({ key, places: places.get(key) ?? 0, decides: rules.has(key) }))
    .filter(({ key, places: count, decides }) => decides || (count > 0 && (!isCompanyDerivedKey(key) || state.fields[key]!.value === "")));
}
