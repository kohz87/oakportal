import type { Ctx } from "@/lib/ctx/types";
import type { CompanyAnswer, CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { checkCompanyAnswers } from "../sources/check-company-answers";
import { tellProblem, type TellProblem } from "./tell-problem";

// One company's answers, checked (checkCompanyAnswers). With tell each is checked by itself: a person or fee that is gone is told and left out,
// and text that is still being typed ("31 Fe") stays as it stands, because the page shows it that way too. Making the documents refuses both.
export async function checkSetupAnswers(
  ctx: Ctx,
  input: { companyId: string; answers: Readonly<Record<string, CompanyAnswer>>; questions: readonly CompanyQuestion[]; recordKeys: ReadonlySet<string>; templateId?: string },
  tell?: TellProblem,
): Promise<Record<string, StoredCompanyAnswer>> {
  const { companyId, answers, questions, recordKeys } = input;
  const check = async (own: Readonly<Record<string, CompanyAnswer>>) => (await checkCompanyAnswers(ctx, { answers: { [companyId]: own }, companyIds: [companyId], questions, recordKeys }))[companyId] ?? {};
  if (!tell) return check(answers);
  const kept: Record<string, StoredCompanyAnswer> = {};
  for (const [key, answer] of Object.entries(answers)) {
    const checked = await tellProblem(tell, { key, templateId: input.templateId, ...("text" in answer ? {} : { gone: true as const }) }, () => check({ [key]: answer }));
    if (checked) Object.assign(kept, checked);
    else if ("text" in answer && answer.text.trim() !== "" && (recordKeys.has(key) || questions.some((question) => question.key === key))) kept[key] = answer;
  }
  return kept;
}
