import type { RepeatPeople } from "./load-repeat-people";

// The people as they are printed: each known full ID number in place of the masked one. The list given is not changed, because that is what is
// stored with the document.
export function peopleToPrint(people: RepeatPeople, numbers: ReadonlyMap<string, string>): RepeatPeople {
  return Object.fromEntries(
    Object.entries(people).map(([tag, list]) => [
      tag,
      list.map((person) => {
        const full = person.idKey ? numbers.get(person.idKey) : undefined;
        if (!full) return person;
        return { ...person, values: Object.fromEntries(Object.entries(person.values).map(([field, value]) => [field, field.endsWith(".identificationNumber") ? full : value])) };
      }),
    ]),
  );
}
