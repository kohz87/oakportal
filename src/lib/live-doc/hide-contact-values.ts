import { HIDDEN_CONTACT_VALUE } from "./hidden-contact-value";
import { hideContactFields } from "./hide-contact-fields";
import type { LiveDocument } from "./live-document";

// The document as somebody who may not read contacts sees it before it is made: every detail that comes from there reads the same, a blank one too,
// so not even that one is blank is told. picked: the details of the people picked for a question. held: the sections a hidden detail decides, which are never said to
// wait for a value. What somebody typed for this document is not the contact's, and stays.
export function hideContactValues({ doc, state }: LiveDocument, picked: ReadonlySet<string>, held: readonly string[]): LiveDocument {
  return {
    doc,
    state: {
      ...state,
      fields: Object.fromEntries(Object.entries(state.fields).map(([key, field]) => [key, field.source !== "person" && (field.source === "contact" || picked.has(key)) ? { ...field, value: HIDDEN_CONTACT_VALUE, sourceNote: null, idKey: null } : field])),
      sections: Object.fromEntries(Object.entries(state.sections).map(([id, section]) => [id, section.by === "default" && held.includes(id) ? { ...section, by: "rule" as const } : section])),
      people: Object.fromEntries(Object.entries(state.people).map(([list, people]) => [list, people.map(hideContactFields)])),
    },
  };
}
