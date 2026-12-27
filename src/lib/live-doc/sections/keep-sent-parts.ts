import type { LiveDocument } from "../live-document";
import type { LivePerson, LiveState } from "../live-state-schema";
import { liveListName } from "../people/live-list-name";
import { withPatternFields } from "../people/with-pattern-fields";

// What came into a document with its added sections besides their text (their questions, lists of people and what they print of a person), as far as the edited document (after) still has it: a section
// may be added and taken out again, or Undo may have taken all of it back. Whether the text needs what is gone is another check's (find-live-doc-problem.ts). Where such a question stands among the
// others means nothing, so it is where the edited document has it.
export function keepSentParts(state: LiveState, after: LiveState, pieces: readonly LiveDocument[]): LiveState {
  const asked = new Set(pieces.flatMap((piece) => piece.state.fieldOrder));
  const fields = Object.fromEntries(Object.entries(state.fields).filter(([key]) => !asked.has(key) || Object.hasOwn(after.fields, key)));
  const rest = state.fieldOrder.filter((key) => !asked.has(key));
  const isSameRest = after.fieldOrder.filter((key) => !asked.has(key)).join() === rest.join();
  const fieldOrder = isSameRest ? after.fieldOrder.filter((key) => Object.hasOwn(fields, key)) : state.fieldOrder.filter((key) => Object.hasOwn(fields, key));
  const printed = new Map<string, Set<string>>();
  for (const { state: piece } of pieces) {
    for (const { pattern } of Object.values(piece.sections)) {
      const list = pattern && liveListName(pattern.attrs);
      if (list === null) continue;
      const all = [...(piece.people[list] ?? []), withPatternFields({ key: "", idKey: null, fields: {} }, [pattern!])].flatMap((one) => Object.keys(one.fields));
      printed.set(list, new Set([...(printed.get(list) ?? []), ...all]));
    }
  }
  const everyone = (one: LiveState, list: string): LivePerson[] => [...(one.people[list] ?? []), ...(one.removedPeople[list] ?? [])];
  const known = <T extends LivePerson>(list: string, person: T): T => {
    const now = everyone(after, list).find(({ key }) => key === person.key);
    return now ? { ...person, fields: Object.fromEntries(Object.entries(person.fields).filter(([key]) => !printed.get(list)!.has(key) || Object.hasOwn(now.fields, key))) } : person;
  };
  const listed = <T extends LivePerson>(all: Readonly<Record<string, T[]>>): Record<string, T[]> =>
    Object.fromEntries(Object.entries(all).flatMap(([list, people]) => (!printed.has(list) ? [[list, people]] : Object.hasOwn(after.people, list) ? [[list, people.map((one) => known(list, one))]] : [])));
  const { itemFields, ...others } = state;
  const about = Object.entries(itemFields ?? {}).filter(([key]) => !pieces.some((piece) => Object.hasOwn(piece.state.itemFields ?? {}, key)) || Object.hasOwn(after.itemFields ?? {}, key));
  return { ...others, ...(about.length > 0 ? { itemFields: Object.fromEntries(about) } : {}), fields, fieldOrder, people: listed(state.people), removedPeople: listed(state.removedPeople) };
}
