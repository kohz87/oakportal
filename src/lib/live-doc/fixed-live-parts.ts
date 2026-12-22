import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import type { LiveState } from "./live-state-schema";

// What no edit may change: which questions, sections and people there are, how each question works, and each section's own settings.
export function fixedLiveParts({ doc, state }: LiveDocument) {
  return {
    fieldOrder: state.fieldOrder,
    questions: state.fieldOrder.map((key) => {
      const { type, label, options, documentYear = false } = state.fields[key]!;
      return { type, label, options, documentYear };
    }),
    sectionOrder: state.sectionOrder,
    settings: liveSectionNodes({ doc, state }).map((node) => node.attrs),
    patterns: state.sectionOrder.map((id) => state.sections[id]!.pattern),
    people: Object.fromEntries(Object.entries(state.people).map(([list, people]) => [list, people.map((one) => ({ key: one.key, idKey: one.idKey, fields: Object.keys(one.fields).sort() }))])),
    removedPeople: state.removedPeople as LiveState["removedPeople"],
  };
}
