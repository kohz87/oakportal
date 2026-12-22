import type { CompanyAnswer, CompanyQuestion, CompanySource } from "./company-answer-types";
import { peopleForQuestion } from "./people-for-question";

// The kept answer when it still holds, else undefined: a person the company no longer lists (and nobody found in contacts), a fee that is
// gone or may no longer be seen, or an answer of the other kind counts as not answered. contacts: the people found with Someone else.
export function currentCompanyAnswer(
  question: CompanyQuestion,
  source: Pick<CompanySource, "people" | "fees">,
  answer: CompanyAnswer | undefined,
  contacts: Readonly<Record<string, { corporate: boolean }>>,
): CompanyAnswer | undefined {
  if (!answer || "text" in answer || "none" in answer) return answer;
  if ("fee" in answer) return question.type === "fee" && source.fees?.some((fee) => fee.id === answer.fee && fee.fixed) ? answer : undefined;
  if (question.type !== "person") return undefined;
  if (peopleForQuestion(question, source.people).some((group) => group.people.some((person) => person.key === answer.person))) return answer;
  // Picked from the list and no longer on it: gone, even when a search found the same contact.
  if (answer.origin === "listed") return undefined;
  const found = answer.person.startsWith("contact:") ? contacts[answer.person] : undefined;
  return found && !(question.peopleOnly && found.corporate) ? answer : undefined;
}
