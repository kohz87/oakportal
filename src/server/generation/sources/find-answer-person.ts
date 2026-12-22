import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import type { PersonQuestionSpec } from "@/lib/templates/company-answers/company-answer-types";
import { peopleForQuestion } from "@/lib/templates/company-answers/people-for-question";
import type { OakDocPerson } from "@/lib/templates/oak-doc/oak-doc-types";
import { contactPerson } from "../contact-person";
import { loadContactDetails } from "../load-contact-details";
import type { CompanyPersonRecord } from "./load-company-people";
import { PERSON_CONTACT_SELECT } from "./person-contact-select";

// The person a key names for one question: one the company lists under a heading the question allows (with that post's details), else a
// live contact found with Someone else (outside is then true). Anyone else, a former director included, is refused.
export async function findAnswerPerson(
  ctx: Ctx,
  input: { question: Pick<PersonQuestionSpec, "label" | "groups" | "peopleOnly">; key: string; people: readonly CompanyPersonRecord[] },
): Promise<{ person: OakDocPerson; outside: boolean }> {
  const { question, key } = input;
  for (const group of peopleForQuestion(question, input.people)) {
    const person = group.people.find((item) => item.key === key)?.records[group.heading];
    if (person) return { person, outside: false };
  }
  const stale = new ValidationError(question.label + ": the chosen person is no longer available. Choose again.");
  if (!key.startsWith("contact:")) throw stale;
  const contact = await getScopedDb(ctx).contact.findFirst({ where: { id: key.slice("contact:".length), deletedAt: null }, select: PERSON_CONTACT_SELECT });
  if (!contact) throw stale;
  if (question.peopleOnly && contact.contactType === "CORPORATE") throw new ValidationError(question.label + ": choose a person, not a company.");
  return { person: contactPerson({ relationship: "", contact }, await loadContactDetails(ctx, [contact.id])), outside: true };
}
