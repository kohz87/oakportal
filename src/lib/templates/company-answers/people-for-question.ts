import type { CompanyPerson, PersonHeading, PersonQuestionSpec } from "./company-answer-types";

const ORDER: readonly PersonHeading[] = ["directors", "secretaries", "shareholders", "officers", "contacts"];

// The people one question offers, in heading order. Each is offered once, under the first heading they fit; companies are left out where
// only a person can act.
export function peopleForQuestion<T extends CompanyPerson>(question: Pick<PersonQuestionSpec, "groups" | "peopleOnly">, people: readonly T[]): { heading: PersonHeading; people: T[] }[] {
  const allowed = ORDER.filter((heading) => question.groups.length === 0 || (question.groups as readonly PersonHeading[]).includes(heading));
  const offered = people.filter((person) => !(question.peopleOnly && person.corporate));
  return allowed
    .map((heading) => ({ heading, people: offered.filter((person) => allowed.find((item) => person.headings.includes(item)) === heading) }))
    .filter((group) => group.people.length > 0);
}
