import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import type { PersonOrigin, PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { peopleForQuestion } from "@/lib/templates/company-answers/people-for-question";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";
import { contactPerson } from "../contact-person";
import { loadContactDetails } from "../load-contact-details";
import { findFormerPerson } from "./find-former-person";
import type { CompanyPeople } from "./load-company-people";
import { PERSON_CONTACT_SELECT } from "./person-contact-select";

// The person an answer names for one question: one the company lists now under a heading the question allows (with that post's details), else
// a live contact found with Someone else. Whoever was picked from the list and is no longer on it is refused, by name, even when they are
// still a contact: a director who has left must not be printed again unnoticed. An answer that does not say where the pick came from counts as
// one from the list when the person has left the company since it was given (since). contactsNeeded: they come from the contacts, so whoever
// picks them must be allowed to read those. place: where the person can choose again, as the refusal says it.
export async function findAnswerPerson(
  ctx: Ctx,
  input: {
    question: Pick<PersonQuestionSpec, "label" | "groups" | "peopleOnly">;
    answer: { person: string; origin?: PersonOrigin };
    company: CompanyPeople;
    since: Date;
    place?: string;
  },
): Promise<{ person: OakDocPerson; origin: PersonOrigin; contactsNeeded: boolean }> {
  const { question, answer, company, place = "On Generate documents" } = input;
  const key = answer.person;
  for (const group of peopleForQuestion(question, company.people)) {
    const person = group.people.find((item) => item.key === key || item.recordKeys.includes(key))?.records[group.heading];
    if (person) return { person, origin: "listed", contactsNeeded: group.heading === "contacts" };
  }
  const former = await findFormerPerson(ctx, { companyId: company.companyId, key, since: input.since });
  const origin = answer.origin ?? (former.left ? "listed" : "other");
  if (origin === "listed" || !key.startsWith("contact:")) {
    const [who, again] = former.name ? [former.name, former.name] : ["The chosen person", "them"];
    throw new ValidationError(
      question.label + ": " + who + " is no longer one of the people " + company.companyName + " lists for this question. " + place + ", choose somebody else, or find " + again + " again with Someone else.",
    );
  }
  const contact = await getScopedDb(ctx).contact.findFirst({ where: { id: key.slice("contact:".length), deletedAt: null }, select: PERSON_CONTACT_SELECT });
  if (!contact) throw new ValidationError(question.label + ": the chosen contact is no longer available. " + place + ", choose again.");
  if (question.peopleOnly && contact.contactType === "CORPORATE") throw new ValidationError(question.label + ": choose a person, not a company.");
  return { person: contactPerson({ relationship: "", contact }, await loadContactDetails(ctx, [contact.id])), origin, contactsNeeded: true };
}
