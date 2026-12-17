import { resolvePersonAnswers } from "@/lib/templates/oak-doc/resolve-person-answers";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { Party } from "@/lib/templates/party/party-types";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";

// What is wrong with the answers about the picked people so far (an answer that is required, a number that is not one, numbers that do
// not add up), by company, in plain words.
export function personAnswerProblems(
  sections: readonly PersonQuestionSection[],
  answers: Readonly<Record<string, OakDocPersonAnswers>>,
  shared: Readonly<Record<string, string>>,
  chosen: (companyId: string, tag: string) => Party[],
): { companyId: string; companyName: string; section: string; key: string; personKey?: string; message: string }[] {
  const problems: { companyId: string; companyName: string; section: string; key: string; personKey?: string; message: string }[] = [];
  const companies = new Map(sections.flatMap((entry) => entry.companies.map((company) => [company.companyId, company.companyName] as const)));
  for (const [companyId, companyName] of companies) {
    const fields: Record<string, PersonQuestionSection["fields"]> = {};
    const people: Record<string, Party[]> = {};
    for (const entry of sections) {
      if (entry.fields.length === 0 || !entry.companies.some((company) => company.companyId === companyId)) continue;
      fields[entry.section] = entry.fields;
      people[entry.section] = chosen(companyId, entry.section);
    }
    for (const issue of resolvePersonAnswers({ fields, people, answers: answers[companyId], shared }).issues) problems.push({ companyId, companyName, ...issue });
  }
  return problems;
}
