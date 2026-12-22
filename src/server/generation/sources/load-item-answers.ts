import type { Ctx } from "@/lib/ctx/types";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { loadBatchQuestions } from "./load-batch-questions";
import { readItemAnswers } from "./read-item-answers";
import { resolveCompanyAnswers, type ResolvedAnswers } from "./resolve-company-answers";

// One batch item's person and fee answers, ready to print, with the questions and types of every template in its batch.
export async function loadItemAnswers(
  ctx: Ctx,
  input: { configuration: unknown; companyId: string; templateIds: readonly string[] },
): Promise<{ specs: FieldSpec[]; questions: CompanyQuestion[]; answers: ResolvedAnswers }> {
  const { specs, questions } = await loadBatchQuestions(ctx, input.templateIds);
  const answers = await resolveCompanyAnswers(ctx, { companyId: input.companyId, answers: readItemAnswers(input.configuration), questions });
  return { specs, questions, answers };
}
