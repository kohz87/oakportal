import type { Ctx } from "@/lib/ctx/types";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { loadBatchFieldSpecs } from "../load-batch-field-specs";

// Every value the templates of a batch ask for, and the person and fee questions among them (as the wizard works them out).
export async function loadBatchQuestions(ctx: Ctx, templateIds: readonly string[]): Promise<{ specs: FieldSpec[]; questions: CompanyQuestion[] }> {
  const specs = (await loadBatchFieldSpecs(ctx, templateIds, null)).filter((spec) => !isCompanyDerivedKey(spec.key));
  return { specs, questions: splitCompanyQuestions(specs).questions };
}
