import { groupSamePerson } from "../group-same-person";
import type { PersonEntry } from "./person-entry";
import { whyNotOnePerson } from "./why-not-one-person";

// Two people of a company with one name, of whom nothing says whether they are one. keys: an entry of each. isCompany: they are companies. hasContact: one of them is in the contacts. mergeOnly: both are, so the contacts are merged instead.
export type SamePersonQuestion = { keys: [string, string]; name: string; text: string; isCompany: boolean; hasContact: boolean; mergeOnly: boolean };

// What a company's page asks about its people: each pair of one name that nothing decides (whyNotOnePerson). Of several that may all be one person, each is asked about once, with the first of them.
export function samePersonQuestions(entries: readonly PersonEntry[]): SamePersonQuestion[] {
  const people = groupSamePerson(entries);
  const mayBe = (a: number, b: number) => [null, "contacts"].includes(whyNotOnePerson(people[a]!, people[b]!));
  const saysOf = (one: readonly PersonEntry[]) => ({ what: [...new Set(one.map(({ what }) => what))].join(" and "), isNameOnly: one.every(({ contactId, numberKey }) => !contactId && !numberKey) });
  return people.flatMap((two, at) =>
    people.slice(0, at).flatMap((one, before): SamePersonQuestion[] => {
      const why = whyNotOnePerson(one, two);
      if (why !== null && why !== "contacts") return [];
      if (people.slice(0, before).some((_, first) => mayBe(first, before) && mayBe(first, at))) return [];
      const [a, b] = [saysOf(one), saysOf(two)];
      const only = " recorded by name only";
      const said = a.isNameOnly && b.isNameOnly ? a.what + ", and " + b.what + ", both" + only : a.what + (a.isNameOnly ? only : "") + ", and " + b.what + (b.isNameOnly ? only : "");
      return [{ keys: [one[0]!.key, two[0]!.key], name: one[0]!.name, text: one[0]!.name + " is here twice: " + said + ".", isCompany: [...one, ...two].some(({ kind }) => kind === "company"), hasContact: [...one, ...two].some(({ contactId }) => contactId), mergeOnly: why === "contacts" }];
    }),
  );
}
