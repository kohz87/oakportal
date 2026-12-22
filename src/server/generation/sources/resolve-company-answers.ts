import type { Ctx } from "@/lib/ctx/types";
import type { CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { personBaseKey } from "@/lib/templates/company-answers/person-base-key";
import { PERSON_ID_NAMES } from "@/lib/templates/company-answers/person-detail-names";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { personItem } from "@/lib/templates/oak-doc/person-item";
import { findAnswerPerson } from "./find-answer-person";
import { loadCompanyPeople } from "./load-company-people";

export type ResolvedAnswers = { values: Record<string, string>; dates: Record<string, string>; idKeys: Record<string, string> };

// What one company's answers print: the name or amount under the question's key and a picked person's other details beside it. ID numbers
// are masked here; idKeys says whose each one is, so the printed copy can carry the full number. A person no longer available throws. An
// answer to a question the templates no longer ask is left out.
export async function resolveCompanyAnswers(
  ctx: Ctx,
  input: { companyId: string; answers: Readonly<Record<string, StoredCompanyAnswer>>; questions: readonly CompanyQuestion[] },
): Promise<ResolvedAnswers> {
  const resolved: ResolvedAnswers = { values: {}, dates: {}, idKeys: {} };
  const asked = input.questions.flatMap((question) => {
    const answer = input.answers[question.key];
    return answer ? [{ question, answer }] : [];
  });
  const people = asked.some(({ answer }) => "person" in answer) ? (await loadCompanyPeople(ctx, input.companyId)).people : [];
  for (const { question, answer } of asked) {
    if ("text" in answer) {
      const details = question.type === "person" ? formatFieldValues(answer.details ?? {}, question.details) : { values: {}, dates: {} };
      Object.assign(resolved.values, details.values, { [question.key]: answer.text });
      Object.assign(resolved.dates, details.dates);
      continue;
    }
    if (question.type !== "person") continue;
    const { person } = await findAnswerPerson(ctx, { question, key: answer.person, people });
    const base = personBaseKey(question.key);
    const item = personItem(base, person);
    // Only the values this question asks for: "nominee.role" may be a question of its own.
    for (const detail of question.details) {
      const id = PERSON_ID_NAMES.some((name) => detail.key === base + "." + name);
      resolved.values[detail.key] = id ? person.identificationNumber : (item.values[detail.key] ?? "");
      if (item.dates[detail.key]) resolved.dates[detail.key] = item.dates[detail.key]!;
      if (id && person.idKey) resolved.idKeys[detail.key] = person.idKey;
    }
    resolved.values[question.key] = person.name;
  }
  return resolved;
}
