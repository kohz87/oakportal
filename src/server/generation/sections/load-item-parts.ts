import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { readItemAgreement } from "../agreement/read-item-agreement";
import { letterFieldValues } from "../agreement/letter-field-values";
import { itemPeople } from "../person-answers/item-people";
import { itemPersonAnswers } from "../person-answers/item-person-answers";
import { loadRepeatPeople, type RepeatPeople } from "../repeats/load-repeat-people";
import { documentSpecs } from "../sources/document-specs";
import { batchQuestions } from "../sources/batch-questions";
import { readItemAnswers } from "../sources/read-item-answers";
import { readRecordChanges } from "../sources/read-record-changes";
import { resolveCompanyAnswers, type ResolvedAnswers } from "../sources/resolve-company-answers";
import type { TellProblem } from "../setup/tell-problem";
import { decideItemSections } from "./decide-item-sections";
import type { BatchTemplate } from "./load-batch-templates";
import { readItemSections } from "./read-item-sections";

export type ItemParts = {
  // The types and questions of every template in the batch, so one typed value prints the same in each document; a field of this one's own text is as that text has it.
  specs: FieldSpec[];
  questions: CompanyQuestion[];
  // This company's own answers, and every typed value as it prints with them.
  answers: ResolvedAnswers;
  typed: Record<string, string>;
  decisions: SectionDecision[];
  // The fields in this document's text: its sections that are on, its standard clauses and what stands outside sections.
  printed: string[];
  yearEnd: string | null | undefined;
  // The people its repeated sections list, on or off, by the list's tag. Empty for a Word template, which reads its own.
  people: RepeatPeople;
};

// What one batch item is made of, for checking it and for making it: both must see the same sections, answers and fields. The sections are
// those decided when the batch started. A chosen person who is gone throws, or counts as no answer with skipGone.
// tell: the preview, where nothing about the people throws (loadRepeatPeople).
// since: when the batch started, which is when its people were picked.
export async function loadItemParts(
  ctx: Ctx,
  input: { configuration: unknown; since: Date; companyId: string; documentId: string; master: Readonly<Record<string, string>>; template: BatchTemplate; templates: readonly BatchTemplate[]; partials: PartialMap; skipGone?: boolean; tell?: TellProblem },
): Promise<ItemParts> {
  const { configuration, companyId, template } = input;
  const filled = letterFieldValues(ctx, input.master);
  const master = { ...input.master, ...filled };
  const batch = batchQuestions(input.templates);
  const specs = documentSpecs(batch.specs, template);
  const { questions } = splitCompanyQuestions(specs);
  const answers = await resolveCompanyAnswers(ctx, { companyId, answers: readItemAnswers(configuration), questions, since: input.since }).catch((err: unknown): ResolvedAnswers => {
    if (input.skipGone && err instanceof ValidationError) return { values: {}, dates: {}, idKeys: {}, typedIds: {}, record: readRecordChanges(readItemAnswers(configuration)) };
    throw err;
  });
  const decisions = await decideItemSections(ctx, { template, companyId, person: readItemSections(configuration), specs, master, answers: answers.values, record: answers.record.values });
  const { printed, asked } = fieldsInUse(template.uses, decisions);
  const typed = { ...formatFieldValues(master, specs).values, ...filled, ...answers.values };
  const people = await loadRepeatPeople(ctx, {
    companyId,
    documentId: input.documentId,
    agreementId: readItemAgreement(configuration),
    since: input.since,
    sections: template.sections,
    on: new Set(decisions.filter((one) => one.on).map((one) => one.id)),
    partials: input.partials,
    placeholders: template.placeholders,
    picks: itemPeople(configuration),
    answers: itemPersonAnswers(configuration),
    master,
    tell: input.tell && ((problem) => input.tell!({ templateId: template.id, ...problem })),
  }).catch((err: unknown): RepeatPeople => {
    if (input.skipGone && err instanceof ValidationError) return {};
    throw err;
  });
  return { specs, questions, answers, typed, decisions, printed, people, yearEnd: documentYearEnd(specs.filter((spec) => asked.includes(spec.key)), master) };
}
