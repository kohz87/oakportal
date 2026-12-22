import type { CompanyAnswers, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { ConfigureDetailsInput } from "../actions/load-configure-details-action";
import type { DocumentPlan } from "./section-plan";

// What to ask the server about the companies on Configure, or null when no document prints anything from a record and nobody was picked. A Word
// template is left out: its file says what it reads.
export function configureDetailsInput(input: { plan: readonly DocumentPlan[]; specs: readonly FieldSpec[]; questions: readonly CompanyQuestion[]; shared: Readonly<Record<string, string>>; answers: CompanyAnswers }): ConfigureDetailsInput | null {
  const plan = input.plan.filter(({ template }) => template.version !== undefined);
  const documents = plan.flatMap(({ companyId, printed, asked }) => {
    const keys = printed.filter(isCompanyDerivedKey);
    return keys.length > 0 ? [{ companyId, yearEnd: documentYearEnd(input.specs.filter(({ key }) => asked.includes(key)), input.shared), keys }] : [];
  });
  const detailed = new Set(input.questions.flatMap((question) => (question.type === "person" && question.details.length > 0 ? [question.key] : [])));
  const picked = Object.entries(input.answers).flatMap(([companyId, own]) => {
    const people = Object.entries(own).filter(([key, answer]) => detailed.has(key) && "person" in answer);
    return people.length > 0 ? [[companyId, Object.fromEntries(people)] as const] : [];
  });
  if (documents.length === 0 && picked.length === 0) return null;
  return {
    templateIds: [...new Set(plan.map(({ template }) => template.id))],
    companyIds: [...new Set(plan.map(({ companyId }) => companyId))],
    templateVersions: Object.fromEntries(plan.map(({ template }) => [template.id, template.version!])),
    companyAnswers: Object.fromEntries(picked),
    documents,
  };
}
