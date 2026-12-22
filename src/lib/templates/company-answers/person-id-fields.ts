import type { CompanyQuestion } from "./company-answer-types";
import { personBaseKey } from "./person-base-key";
import { PERSON_ID_NAMES } from "./person-detail-names";

// The ID-number fields the person questions supply ("nominee.idNumber"): each prints the picked person's number and nobody else's.
export function personIdFields(questions: readonly CompanyQuestion[]): string[] {
  return questions.flatMap((question) => (question.type === "person" ? PERSON_ID_NAMES.map((name) => personBaseKey(question.key) + "." + name) : []));
}
