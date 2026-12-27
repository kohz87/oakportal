import { groupSamePerson } from "../group-same-person";
import { compareNumbers, type NumbersCompared } from "./compare-numbers";
import type { PersonEntry } from "./person-entry";
import { whyNotOnePerson } from "./why-not-one-person";

// Two people of a company with one name, of whom nothing says whether they are one. keys: an entry of each. isCompany: they are companies. hasContact: one of them is in the contacts. mergeOnly: both are, so the contacts are merged instead.
// notSame: their ID numbers are not the same, which is said and not asked: a number has to be corrected first.
export type SamePersonQuestion = { keys: [string, string]; name: string; text: string; isCompany: boolean; hasContact: boolean; mergeOnly: boolean; notSame: boolean };

const NUMBERS: Record<NumbersCompared, string> = {
  none: "",
  same: " The same is recorded as the ID number of both.",
  alike: " Their ID numbers are written differently.",
  other: " Their ID numbers are not the same.",
};

// What a company's page says about its people: each pair of one name that nothing decides (whyNotOnePerson), and each whose ID numbers are not the same, unless each has a contact of their own, for then they are two. Of several that may all be
// one person, each is asked about once, with the first of them.
export function samePersonQuestions(entries: readonly PersonEntry[]): SamePersonQuestion[] {
  const people = groupSamePerson(entries);
  const kindOf = (a: number, b: number) => {
    const why = whyNotOnePerson(people[a]!, people[b]!);
    if (why === "number") return [a, b].every((at) => people[at]!.some(({ contactId }) => contactId)) ? null : "notSame";
    return why === null || why === "contacts" ? "ask" : null;
  };
  const numbersOf = (one: readonly PersonEntry[]) => one.flatMap(({ numbers }) => numbers);
  const saysOf = (one: readonly PersonEntry[]) => ({ what: [...new Set(one.map(({ what }) => what))].join(" and "), isNameOnly: numbersOf(one).length === 0 && one.every(({ contactId }) => !contactId) });
  return people.flatMap((two, at) =>
    people.slice(0, at).flatMap((one, before): SamePersonQuestion[] => {
      const kind = kindOf(before, at);
      if (kind === null || people.slice(0, before).some((_, first) => kindOf(first, before) === kind && kindOf(first, at) === kind)) return [];
      const [a, b] = [saysOf(one), saysOf(two)];
      const only = " recorded by name only";
      const said = a.isNameOnly && b.isNameOnly ? a.what + ", and " + b.what + ", both" + only : a.what + (a.isNameOnly ? only : "") + ", and " + b.what + (b.isNameOnly ? only : "");
      const all = [...one, ...two];
      return [
        {
          keys: [one[0]!.key, two[0]!.key],
          name: one[0]!.name,
          text: one[0]!.name + " is here twice: " + said + "." + NUMBERS[compareNumbers(numbersOf(one), numbersOf(two))],
          isCompany: all.some((entry) => entry.kind === "company"),
          hasContact: all.some(({ contactId }) => contactId),
          mergeOnly: whyNotOnePerson(one, two) === "contacts",
          notSame: kind === "notSame",
        },
      ];
    }),
  );
}
