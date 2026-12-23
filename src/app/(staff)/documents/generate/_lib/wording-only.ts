import { isPageOnlyValue } from "@/lib/live-doc/is-page-only-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// A document somebody wrote in, as it is kept with the batch: its text, and only the values typed on its page. What the records and the answers gave (addresses,
// amounts, ID numbers) is blank, because the server reads it again; such a
// blank is nobody's typing. A listed person keeps the name, by which the page lists them.
export function wordingOnly({ doc, state }: LiveDocument): LiveDocument {
  const person = <T extends LivePerson>(one: T): T =>
    one.other ? one : { ...one, fields: Object.fromEntries(Object.entries(one.fields).map(([key, field]) => [key, key === "name" || key === "heading" || (field.source === "person" && !key.startsWith("item.")) ? field : { value: "", source: field.source }])) };
  const each = <T extends LivePerson>(lists: Record<string, T[]>) => Object.fromEntries(Object.entries(lists).map(([list, people]) => [list, people.map(person)]));
  return {
    doc,
    state: {
      ...state,
      fields: Object.fromEntries(Object.entries(state.fields).map(([key, field]) => [key, isPageOnlyValue(key, field) ? field : { ...field, value: "", source: field.source === "person" ? "batch" : field.source, sourceNote: null, idKey: null }])),
      people: each(state.people),
      removedPeople: each(state.removedPeople),
    },
  };
}
