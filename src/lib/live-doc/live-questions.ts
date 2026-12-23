import { isRecordDetail } from "./is-record-detail";
import type { LiveDocument } from "./live-document";
import { liveFieldPlaces } from "./live-field-places";
import { liveSectionNodes } from "./live-section-nodes";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";

// One question of the document screen: how many places in the text show it, and whether a section depends on it.
export type LiveQuestion = { key: string; places: number; decides: boolean };

// What the document needs with the sections it has now, in its own order. questions: what somebody has to answer; details: what Oakportal read from
// a record, which can be changed too.
export function liveQuestions(live: LiveDocument): { questions: LiveQuestion[]; details: LiveQuestion[] } {
  const { state } = live;
  const places = liveFieldPlaces(live).text;
  const rules = new Set(liveSectionNodes(live).flatMap(({ attrs }) => (attrs.use !== "required" ? (wholeRule(attrs)?.field ?? []) : [])));
  const used = state.fieldOrder.map((key) => ({ key, places: places.get(key) ?? 0, decides: rules.has(key) })).filter((one) => one.decides || one.places > 0);
  return { questions: used.filter(({ key }) => !isRecordDetail(key)), details: used.filter(({ key }) => isRecordDetail(key)) };
}
