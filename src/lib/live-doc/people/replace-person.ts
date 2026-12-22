import { isIdName } from "@/lib/live-doc/is-id-name";
import type { PersonRef } from "@/lib/live-doc/make-live-people";
import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";

// Marks a listed person as somebody else than the record they were read from, after another name was typed for them: their ID number becomes a
// blank, no signer is matched by the record any more (personSignKey), and reading the record again changes nothing here. mark is made anew each time
// (newSignatureId). The other details stay, for the person who typed the name to check.
export function replacePerson(state: LiveState, { list, key }: PersonRef, mark: string): LiveState {
  const change = <T extends LivePerson>(lists: Record<string, T[]>): Record<string, T[]> => {
    if (!Object.hasOwn(lists, list)) return lists;
    return {
      ...lists,
      [list]: lists[list]!.map((one) => (one.key !== key ? one : { ...one, other: mark, fields: Object.fromEntries(Object.entries(one.fields).map(([name, field]) => [name, isIdName(name) ? { value: "", source: "person" as const } : field])) })),
    };
  };
  return { ...state, people: change(state.people), removedPeople: change(state.removedPeople) };
}
