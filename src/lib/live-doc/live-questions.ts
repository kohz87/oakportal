import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { LiveDocument } from "./live-document";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { liveFieldPlaces } from "./live-field-places";
import { liveSectionNodes } from "./live-section-nodes";

// One question of the document screen: how many places in the text show it, and whether a section depends on it.
export type LiveQuestion = { key: string; places: number; decides: boolean };

// The questions the document needs with the sections it has now, in its own order. A value Oakportal read from a record is a question only
// while it is blank, was typed or decides a section; it can always be changed by clicking it in the text.
export function liveQuestions(live: LiveDocument): LiveQuestion[] {
  const { state } = live;
  const places = liveFieldPlaces(live).text;
  const rules = new Set(liveSectionNodes(live).flatMap(({ attrs }) => (attrs.use !== "required" ? (wholeRule(attrs)?.field ?? []) : [])));
  return state.fieldOrder
    .map((key) => ({ key, places: places.get(key) ?? 0, decides: rules.has(key) }))
    .filter(({ key, places: count, decides }) => decides || (count > 0 && (!isCompanyDerivedKey(key) || state.fields[key]!.value === "" || state.fields[key]!.source === "person")));
}
