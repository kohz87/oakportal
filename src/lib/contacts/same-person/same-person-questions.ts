import { groupSamePerson } from "../group-same-person";
import type { PersonEntry } from "./person-entry";
import { whyNotOnePerson } from "./why-not-one-person";

// Two people of a company with one name, of whom nothing says whether they are one. keys: an entry of each. text: what each holds. isCompany: they are companies. hasContact: one of them is in the contacts. mergeOnly: both are, so the contacts are merged instead.
export type SamePersonQuestion = { keys: [string, string]; name: string; text: string; isCompany: boolean; hasContact: boolean; mergeOnly: boolean };

// What a company's page asks about its people: each pair of one name that nothing decides (whyNotOnePerson) and of whom one has no ID number to go by. Of several that may all be one person, each is asked about once, with the first of them.
export function samePersonQuestions(entries: readonly PersonEntry[]): SamePersonQuestion[] {
  const people = groupSamePerson(entries);
  const hasNumber = (one: readonly PersonEntry[]) => one.some(({ numberKey, contactNumberKey }) => numberKey || contactNumberKey);
  const mayBe = (a: number, b: number) => [null, "contacts"].includes(whyNotOnePerson(people[a]!, people[b]!)) && !(hasNumber(people[a]!) && hasNumber(people[b]!));
  const listed = (words: readonly string[]) => [...new Set(words)].join(" and ");
  const whatOf = (one: readonly PersonEntry[]) => listed(one.map(({ what }) => what));
  const saysOf = (one: readonly PersonEntry[]) => whatOf(one) + ", " + (listed(one.flatMap(({ numbers }) => numbers.map(({ said }) => said))) || "no ID number");
  return people.flatMap((two, at) =>
    people.slice(0, at).flatMap((one, before): SamePersonQuestion[] => {
      if (!mayBe(before, at) || people.slice(0, before).some((_, first) => mayBe(first, before) && mayBe(first, at))) return [];
      const all = [...one, ...two];
      // The same number, too short to say by itself that they are one.
      const isSameNumber = one.some(({ numbers }) => numbers.some(({ hash }) => two.some((other) => other.numbers.some((number) => number.hash === hash))));
      const text = "The name " + one[0]!.name + " is here twice: " + (isSameNumber ? whatOf(one) + "; " + whatOf(two) + ", both with the same ID number." : saysOf(one) + "; " + saysOf(two) + ".");
      return [{ keys: [one[0]!.key, two[0]!.key], name: one[0]!.name, text, isCompany: all.some(({ kind }) => kind === "company"), hasContact: all.some(({ contactId }) => contactId), mergeOnly: whyNotOnePerson(one, two) === "contacts" }];
    }),
  );
}
