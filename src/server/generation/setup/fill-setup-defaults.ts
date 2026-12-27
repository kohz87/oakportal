import type { Ctx } from "@/lib/ctx/types";
import type { CompanyAnswers, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { withDefaultAnswers } from "@/lib/templates/company-answers/with-default-answers";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { defaultPicks } from "@/lib/templates/party/default-picks";
import { legacyAnswersToPicks } from "@/lib/templates/party/legacy-answers-to-picks";
import { loadPersonQuestions } from "../person-answers/load-person-questions";
import { offeredTo } from "@/lib/templates/party/offered-to";
import type { PartialMap } from "@/lib/templates/render-types";
import type { BatchTemplate } from "../sections/load-batch-templates";
import type { PersonQuestionSection } from "../person-answers/person-question-types";
import { loadCompanySources } from "../sources/load-company-sources";

export type SetupAnswers = { companyAnswers: CompanyAnswers; people: Record<string, Record<string, string[]>>; personAnswers: Record<string, OakDocPersonAnswers> };
export type FilledSetup = SetupAnswers & { sources: CompanySource[]; lists: PersonQuestionSection[] };

// The answers of a batch with a default for everything nobody has touched yet: the only person who fits a question, the single fee of its
// service, and everyone in a list that starts with everyone. An answer that is there, even "nothing on purpose", is kept. Answers saved by name, before
// people had keys, move to their keys. sources and lists are what each company offers, read once for this and for the page.
// offered: every question a document of the batch asks, also one that another template asks as something else; only questions get a default here.
export async function fillSetupDefaults(ctx: Ctx, input: { answers: SetupAnswers; templates: readonly Pick<BatchTemplate, "id" | "contentJson" | "placeholders">[]; partials: PartialMap; companies: readonly { id: string; name: string }[]; questions: readonly CompanyQuestion[]; offered?: readonly CompanyQuestion[] }): Promise<FilledSetup> {
  const { answers, companies, questions } = input;
  const [sources, lists] = await Promise.all([
    loadCompanySources(ctx, { companies, questions: input.offered ?? questions }),
    loadPersonQuestions(ctx, { templateIds: input.templates.map(({ id }) => id), templates: input.templates, partials: input.partials, companyIds: companies.map(({ id }) => id) }),
  ]);
  let { people, personAnswers } = answers;
  for (const { section: tag, rule, companies: offering } of lists) {
    for (const company of offering) {
      const { companyId } = company;
      if (people[companyId]?.[tag] !== undefined) continue;
      const candidates = offeredTo(company);
      const legacy = legacyAnswersToPicks(personAnswers[companyId]?.[tag] ?? {}, candidates);
      const picks = legacy.picks.length > 0 ? (rule.single ? legacy.picks.slice(0, 1) : legacy.picks) : defaultPicks(rule, candidates);
      people = { ...people, [companyId]: { ...people[companyId], [tag]: picks } };
      if (Object.keys(legacy.answers).length > 0) personAnswers = { ...personAnswers, [companyId]: { ...personAnswers[companyId], [tag]: legacy.answers } };
    }
  }
  return { companyAnswers: withDefaultAnswers(answers.companyAnswers, questions, sources), people, personAnswers, sources, lists };
}
