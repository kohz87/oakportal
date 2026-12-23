import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { personFieldLabel } from "@/lib/live-doc/person-field-label";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealPart } from "./seal-part";

// The text of a live document: its words, which hold those of its standard clauses, every value and everybody it lists. typedIds: the ID numbers typed for it in full, which a
// stored document has masked and the page of who typed them has not.
export function sealLiveText({ doc, state }: LiveDocument, typedIds: TypedIds): DocumentSeal {
  const part = (name: string, label: string, { value, idKey }: { value: string; idKey?: string | null }): DocumentSeal =>
    value === HIDDEN_CONTACT_VALUE ? { [name]: { label, mark: null } } : sealPart(name, label, ((idKey && typedIds[idKey]) || value).trim());
  return Object.assign(
    sealPart("words", "the wording", { doc, agreement: state.agreement, emptyDetails: state.emptyDetails }),
    ...Object.entries(state.fields).map(([key, field]) => part("value " + key, field.label || key, field)),
    ...Object.entries(state.people).flatMap(([list, people]) => [
      sealPart("listed " + list, "who is listed", people.map(({ key }) => key)),
      ...people.flatMap(({ key: who, fields }) => Object.entries(fields).map(([key, field]) => part("listed " + list + " " + who + " " + key, (fields.name?.value || "A person") + ": " + personFieldLabel(list, key), field))),
    ]),
  ) as DocumentSeal;
}
