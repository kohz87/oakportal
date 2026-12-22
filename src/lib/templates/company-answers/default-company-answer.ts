import type { CompanyAnswer, CompanyQuestion, CompanySource } from "./company-answer-types";
import { peopleForQuestion } from "./people-for-question";

// The answer a question starts with: the only person who fits, or the single fee of the service the template names. Undefined when there
// is a choice to make. When contacts are hidden from this person and may be picked, nobody is certain to be the only one.
export function defaultCompanyAnswer(question: CompanyQuestion, source: Pick<CompanySource, "people" | "contactsHidden" | "fees">): CompanyAnswer | undefined {
  if (question.type === "person") {
    if (source.contactsHidden && (question.groups.length === 0 || question.groups.includes("contacts"))) return undefined;
    const people = peopleForQuestion(question, source.people).flatMap((group) => group.people);
    return people.length === 1 && people[0] ? { person: people[0].key, origin: "listed" } : undefined;
  }
  const wanted = question.service?.trim().toLowerCase();
  if (!wanted || !source.fees) return undefined;
  const fees = source.fees.filter((fee) => [fee.service, fee.family].some((name) => name.trim().toLowerCase() === wanted));
  return fees.length === 1 && fees[0]?.fixed ? { fee: fees[0].id } : undefined;
}
