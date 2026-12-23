import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { ConfigureDetailsInput } from "../actions/load-configure-details-action";
import { documentRecordKeys } from "./document-record-keys";
import type { DocumentPlan } from "./section-plan";

// What to ask the server about the companies on Configure, or null when no document prints anything from a record and nobody was picked. A Word
// template that names no company field is left out, with the picks only it asks for: the server refuses an answer to a question the templates
// it is given do not ask. Changed record values are not sent: the answer is what the record itself holds.
export function configureDetailsInput(input: { plan: readonly DocumentPlan[]; specs: readonly FieldSpec[]; shared: Readonly<Record<string, string>>; answers: CompanyAnswers }): ConfigureDetailsInput | null {
  const plan = input.plan.filter(({ template }) => template.version !== undefined || template.recordKeys);
  const documents = plan.flatMap((one) => {
    const { companyId, template, asked } = one;
    const keys = documentRecordKeys(one);
    return keys.length > 0 ? [{ companyId, templateId: template.id, yearEnd: documentYearEnd(input.specs.filter(({ key }) => asked.includes(key)), input.shared), keys }] : [];
  });
  const { questions } = splitCompanyQuestions(mergeFieldSpecs(plan.map(({ template }) => template.fieldSpecs)).filter(({ key }) => !isCompanyDerivedKey(key)));
  const detailed = new Set(questions.flatMap((question) => (question.type === "person" && question.details.length > 0 ? [question.key] : [])));
  const picked = Object.entries(input.answers).flatMap(([companyId, own]) => {
    const people = Object.entries(own).filter(([key, answer]) => detailed.has(key) && "person" in answer);
    return people.length > 0 ? [[companyId, Object.fromEntries(people)] as const] : [];
  });
  if (documents.length === 0 && picked.length === 0) return null;
  return {
    templateIds: [...new Set(plan.map(({ template }) => template.id))],
    companyIds: [...new Set(plan.map(({ companyId }) => companyId))],
    templateVersions: Object.fromEntries(plan.flatMap(({ template }) => (template.version === undefined ? [] : [[template.id, template.version]]))),
    companyAnswers: Object.fromEntries(picked),
    documents,
  };
}
