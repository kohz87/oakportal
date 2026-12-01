import { includedPeople } from "@/lib/templates/oak-doc/included-people";
import { resolvePersonAnswers } from "@/lib/templates/oak-doc/resolve-person-answers";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// What is wrong with the answers about people so far (an answer that is required, a number that is not one, numbers that do not add up),
// by company, in plain words.
export function personAnswerProblems(
  sections: readonly PersonQuestionSection[],
  answers: Readonly<Record<string, OakDocPersonAnswers>>,
  shared: Readonly<Record<string, string>>,
): { companyId: string; companyName: string; section: string; key: string; personKey?: string; message: string }[] {
  const problems: { companyId: string; companyName: string; section: string; key: string; personKey?: string; message: string }[] = [];
  const companies = new Map(sections.flatMap((entry) => entry.companies.map((company) => [company.companyId, company.companyName] as const)));
  for (const [companyId, companyName] of companies) {
    const fields: Record<string, PersonQuestionSection["fields"]> = {};
    const people: Record<string, { key: string; name: string }[]> = {};
    for (const entry of sections) {
      const here = entry.companies.find((company) => company.companyId === companyId);
      if (!here) continue;
      fields[entry.section] = entry.fields;
      people[entry.section] = includedPeople(here.people, answers[companyId]?.[entry.section]);
    }
    for (const issue of resolvePersonAnswers({ fields, people, answers: answers[companyId], shared }).issues) problems.push({ companyId, companyName, ...issue });
  }
  return problems;
}
