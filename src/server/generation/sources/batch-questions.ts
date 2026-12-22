import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { batchFieldSpecs } from "../batch-field-specs";
import type { BatchTemplate } from "../sections/load-batch-templates";

// Every value the templates of a batch ask for, and the person and fee questions among them (as the wizard works them out).
export function batchQuestions(templates: readonly Pick<BatchTemplate, "placeholders" | "uses">[]): { specs: FieldSpec[]; questions: CompanyQuestion[] } {
  const specs = batchFieldSpecs(templates, null).filter((spec) => !isCompanyDerivedKey(spec.key));
  return { specs, questions: splitCompanyQuestions(specs).questions };
}
