import { HIDDEN_CONTACT_VALUE } from "@/lib/live-doc/hidden-contact-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { personFieldLabel } from "@/lib/live-doc/person-field-label";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealPart } from "./seal-part";

export interface SealLiveTextOptions {
  /** The ID numbers typed for it in full, which a stored document has masked and the page of who typed them has not. */
  typedIds: TypedIds;
  /** Marks of the ID numbers of records its page prints in full (idNumberMarks), which the text shows behind a mask only. */
  ids: Readonly<Record<string, string>>;
  /** This person may not read contacts: a detail that is hidden from them (hideContactValues) has no mark. To anybody else those are words like any other. */
  hides: boolean;
}

// The text of a live document: its words, which hold those of its standard clauses, every value and everybody it lists.
export function sealLiveText({ doc, state }: LiveDocument, { typedIds, ids, hides }: SealLiveTextOptions): DocumentSeal {
  const part = (name: string, label: string, value: string, idKey: string | null): DocumentSeal => {
    if (hides && value === HIDDEN_CONTACT_VALUE) return { [name]: { label, mark: null } };
    const text = ((idKey && typedIds[idKey]) || value).trim();
    return sealPart(name, label, idKey && ids[idKey] ? [text, ids[idKey]] : text);
  };
  return Object.assign(
    sealPart("words", "the wording", { doc, agreement: state.agreement, emptyDetails: state.emptyDetails }),
    ...Object.entries(state.fields).map(([key, field]) => part("value " + key, field.label || key, field.value, field.idKey)),
    ...Object.entries(state.people).flatMap(([list, people]) => [
      sealPart("listed " + list, "who is listed", people.map(({ key }) => key)),
      ...people.flatMap(({ key: who, fields }) => Object.entries(fields).map(([key, field]) => part("listed " + list + " " + who + " " + key, (fields.name?.value || "A person") + ": " + personFieldLabel(list, key, state.itemFields), field.value, readLiveField(state, { key, person: { list, key: who } })?.idKey ?? null))),
    ]),
  ) as DocumentSeal;
}
