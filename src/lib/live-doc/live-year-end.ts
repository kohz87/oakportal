import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { LiveDocument } from "./live-document";
import { liveFieldPlaces } from "./live-field-places";
import { liveFieldSpecs } from "./live-field-specs";
import { liveSectionNodes } from "./live-section-nodes";

// The financial year a live document is about, by the rule of documentYearEnd, from the questions its sections ask now. A question whose
// place in the text was written over still counts: the document is about that year all the same.
export function liveYearEnd(live: LiveDocument): string | null | undefined {
  const { state } = live;
  const { text, elsewhere } = liveFieldPlaces(live);
  const rules = liveSectionNodes(live).flatMap(({ attrs: { id, rule, use } }) => (rule && use !== "required" ? [{ field: rule.field, open: ["rule", "default"].includes(state.sections[id]!.by) }] : []));
  const asked = (key: string) => text.has(key) || rules.some((rule) => rule.open && rule.field === key) || !(elsewhere.has(key) || rules.some((rule) => rule.field === key));
  const values = Object.fromEntries(Object.entries(state.fields).map(([key, field]) => [key, field.value]));
  return documentYearEnd(liveFieldSpecs(state).filter(({ key }) => !isCompanyDerivedKey(key) && asked(key)), values);
}
