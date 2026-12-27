import type { LiveDocument } from "./live-document";
import type { LivePerson } from "./live-state-schema";
import { liveSectionNodes } from "./live-section-nodes";

// What no edit may change: which questions and sections there are, how each question works, each section's own settings, the agreement it prints, where its resolutions go, and who the people
// are. Whoever was taken out is compared by key: the order they went in means nothing.
export function fixedLiveParts({ doc, state }: LiveDocument) {
  const who = ({ idKey, fields }: LivePerson) => ({ idKey, fields: Object.keys(fields).sort() });
  return {
    fieldOrder: state.fieldOrder,
    questions: state.fieldOrder.map((key) => {
      const { type, label, options, documentYear = false, help = "", optional = false } = state.fields[key]!;
      return { type, label, options, documentYear, help, optional };
    }),
    sectionOrder: state.sectionOrder,
    agreement: state.agreement ?? null,
    emptyDetails: state.emptyDetails ?? null,
    itemFields: state.itemFields ?? {},
    resolutionsUnder: state.resolutionsUnder ?? null,
    settings: liveSectionNodes({ doc, state }).map((node) => node.attrs),
    patterns: state.sectionOrder.map((id) => state.sections[id]!.pattern),
    people: Object.fromEntries(Object.entries(state.people).map(([list, people]) => [list, people.map((one) => ({ key: one.key, ...who(one) }))])),
    removedPeople: Object.fromEntries(
      Object.entries(state.removedPeople).flatMap(([list, people]) =>
        people.map((one) => [list + "\n" + one.key, { ...who(one), copies: Object.fromEntries(Object.entries(one.parked).map(([id, node]) => [id, node.attrs])) }]),
      ),
    ),
  };
}
