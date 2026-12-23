import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import type { PartialMap } from "@/lib/templates/render-types";
import { decideSections, type SectionDecision } from "@/lib/templates/sections/decide-sections";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { batchFieldSpecs } from "../batch-field-specs";
import { loadGenerationCompanies } from "../load-generation-companies";
import { planBatchItems, type PlanCompany, type PlannedItem } from "../plan-batch-items";
import type { startGenerationBatchSchema } from "../schemas";
import { checkSectionTicks } from "../sections/check-section-ticks";
import { keepAskedAnswers } from "../sections/keep-asked-answers";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { loadPickedTemplates } from "../sections/load-picked-templates";
import { loadRuleValues } from "../sections/load-rule-values";
import { batchQuestions } from "../sources/batch-questions";
import { changeableRecordKeys } from "../sources/changeable-record-keys";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { checkSetupAnswers } from "./check-setup-answers";
import { checkSetupPicks } from "./check-setup-picks";
import { fillSetupDefaults, type FilledSetup } from "./fill-setup-defaults";
import type { OwnDocumentAnswers } from "./own-answers-schema";
import { setupListProblems } from "./setup-list-problems";
import type { TellProblem } from "./tell-problem";

export type BatchArgs = Omit<z.output<typeof startGenerationBatchSchema>, "people"> & { people?: Record<string, Record<string, string[]>> };

// One document of a batch before it is made: its template as the page showed it, its sections, the values typed for it, and what its batch item
// keeps, from which it is made now or again later.
export type PreparedDocument = PlannedItem & {
  source: BatchTemplate;
  decisions: SectionDecision[];
  master: Record<string, string>;
  answers: Record<string, StoredCompanyAnswer>;
  picks: Record<string, string[]> | null;
  configuration: Record<string, unknown>;
};

export type PreparedBatch = {
  // The version each template has now, to see whether one changed since the page showed it.
  versions: Record<string, number>;
  companies: PlanCompany[];
  templates: BatchTemplate[];
  partials: PartialMap;
  specs: FieldSpec[];
  questions: CompanyQuestion[];
  documents: PreparedDocument[];
  // With fillDefaults: the answers with the defaults, and what each company offers.
  filled: FilledSetup | null;
};

type Answers = Record<string, StoredCompanyAnswer>;

// Everything a batch decides before it writes: the checks, the defaults, which sections each document has and what each is made from. The batch and
// its preview (openSetupDocuments) both come through here, so what the page shows is what is made. With tell, what would stop the batch is told and left out
// of the preview; without, it throws.
export async function prepareBatch(ctx: Ctx, args: BatchArgs, tell?: TellProblem): Promise<PreparedBatch> {
  const templateIds = [...new Set(args.templateIds)];
  const companyIds = [...new Set(args.companyIds)];
  const { plans, templates, partials, versions } = await loadPickedTemplates(ctx, templateIds, args.templateVersions);
  const companies = await loadGenerationCompanies(ctx, companyIds);
  if (companies.length === 0) throw new ValidationError("Choose at least one company.");
  checkSectionTicks(ctx, { ticks: args.sections, companyIds, templates });
  const { specs, questions } = batchQuestions(templates);
  const given = { companyAnswers: args.companyAnswers, people: args.people ?? {}, personAnswers: args.personAnswers };
  const filled = args.fillDefaults ? await fillSetupDefaults(ctx, { answers: given, templateIds, companies, questions }) : null;
  const people = filled?.people ?? args.people;
  const personAnswers = filled?.personAnswers ?? args.personAnswers;
  const own = Object.entries(args.own).flatMap(([companyId, list]) => Object.entries(list).map(([templateId, answers]) => ({ companyId, templateId, answers })));
  if (own.some(({ companyId, templateId }) => !companyIds.includes(companyId) || !templateIds.includes(templateId))) throw new ValidationError("An answer is for a document that is not in this batch.");

  const picks: Record<string, Record<string, string[]>> = {};
  for (const [companyId, lists] of Object.entries(people ?? {})) picks[companyId] = await checkSetupPicks(ctx, { companyId, companyIds, picks: lists }, tell);

  const companyAnswers = filled?.companyAnswers ?? args.companyAnswers;
  if (Object.keys(companyAnswers).some((id) => !companyIds.includes(id))) throw new ValidationError("A chosen company is not in this batch.");
  const recordKeys = await changeableRecordKeys(templates, { ...companyAnswers, ...Object.fromEntries(own.map(({ answers }, i) => ["own " + i, answers.companyAnswers ?? {}])) });
  const anyRecordKey = new Set([...recordKeys.values()].flatMap((keys) => [...keys]));
  // The page keeps what was answered for a document that was taken out of the batch again: nobody asks that now. From anyone else it is a mistake, and refused.
  const asked = (answers: BatchArgs["companyAnswers"][string]) => (args.fillDefaults ? Object.fromEntries(Object.entries(answers).filter(([key]) => anyRecordKey.has(key) || questions.some((question) => question.key === key))) : answers);
  const check = (companyId: string, answers: BatchArgs["companyAnswers"][string], templateId?: string) => checkSetupAnswers(ctx, { companyId, answers: asked(answers), questions, recordKeys: anyRecordKey, templateId }, tell);
  const resolve = async (companyId: string, answers: Answers) => {
    const { values, record } = await resolveCompanyAnswers(ctx, { companyId, answers, questions, since: new Date() });
    return { id: companyId, answers: values, record: record.values };
  };
  const checked = new Map<string, Answers>();
  for (const [companyId, answers] of Object.entries(companyAnswers)) checked.set(companyId, await check(companyId, answers));
  const resolved = await Promise.all(companyIds.map((id) => resolve(id, checked.get(id) ?? {})));
  const ruleValues = await loadRuleValues(ctx, { templates, specs, master: args.masterValues, companies: resolved });

  const plan: { document: Omit<PreparedDocument, "configuration">; asked: string[]; mine?: OwnDocumentAnswers }[] = [];
  for (const planned of planBatchItems(plans, companies, new Date())) {
    const source = templates.find((one) => one.id === planned.template.id);
    if (!source) continue;
    const { id: companyId } = planned.company;
    const mine = own.find((one) => one.companyId === companyId && one.templateId === source.id)?.answers;
    const shared = checked.get(companyId) ?? {};
    let values = ruleValues[companyId]?.[source.id] ?? {};
    let answers = shared;
    const master = { ...args.masterValues, ...mine?.masterValues };
    if (mine) {
      // An answer given here stands in for the shared one, "nothing on purpose" too.
      const instead = mine.companyAnswers ?? {};
      answers = { ...Object.fromEntries(Object.entries(shared).filter(([key]) => !Object.hasOwn(instead, key))), ...(await check(companyId, instead, source.id)) };
      values = (await loadRuleValues(ctx, { templates: [source], specs, master, companies: [await resolve(companyId, answers)] }))[companyId]?.[source.id] ?? {};
    }
    const { batch, companies: ticked } = args.sections;
    const decisions = decideSections(source.sections, { person: ticked[companyId]?.[source.id], batch: batch[source.id], values });
    const ownPicks = mine?.people && (await checkSetupPicks(ctx, { companyId, companyIds, picks: mine.people, templateId: source.id }, tell));
    const document = { ...planned, source, decisions, master, answers, picks: people || ownPicks ? { ...picks[companyId], ...ownPicks } : null };
    plan.push({ document, asked: fieldsInUse(source.uses, decisions).asked, mine });
  }
  // A value must suit the type its template sets or stores (a date must be a date). A type only guessed from the name never refuses, and
  // neither does a value that only sections left out would use.
  if (!tell) {
    for (const { shown, asked } of [{ shown: args.masterValues, asked: plan.flatMap(({ asked }) => asked) }, ...plan.flatMap(({ mine, asked }) => (mine?.masterValues ? [{ shown: mine.masterValues, asked }] : []))]) {
      const keys = new Set(asked);
      for (const spec of batchFieldSpecs(templates, Object.keys(shown).filter((key) => keys.has(key)))) {
        const problem = fieldValueProblem(spec, shown[spec.key] ?? "");
        if (problem) throw new ValidationError(spec.label + ": " + problem, { masterValues: [spec.label + ": " + problem] });
      }
    }
  }
  const askedBy = plan.map(({ document: { company, source }, asked }) => ({ companyId: company.id, asked: isOakDocTemplate(source.contentJson) ? [...asked, ...(recordKeys.get(source.id) ?? [])] : asked }));
  const kept = keepAskedAnswers(Object.fromEntries(checked), questions, askedBy);
  const documents = plan.map(({ document, mine }): PreparedDocument => {
    const { company, template, decisions } = document;
    const answers = (mine ? keepAskedAnswers({ [company.id]: document.answers }, questions, askedBy) : kept)[company.id];
    return {
      ...document,
      answers: answers ?? {},
      configuration: {
        companyName: company.name,
        templateName: template.name,
        ...(personAnswers[company.id] ? { personAnswers: personAnswers[company.id] } : {}),
        ...(answers ? { companyAnswers: answers } : {}),
        // Which sections this document has and why, so making it later, or again, gives the same ones.
        ...(decisions.length > 0 ? { sections: decisions.map(({ id, on, by }) => ({ id, on, by })) } : {}),
        ...(document.picks ? { people: document.picks } : {}),
        // The shared values typed for this document only.
        ...(mine?.masterValues ? { ownValues: mine.masterValues } : {}),
      },
    };
  });
  if (filled) {
    const problems = await setupListProblems(ctx, { filled, documents, master: args.masterValues });
    if (tell) problems.forEach(({ key, message }) => tell({ key, message }));
    else if (problems.length > 0) throw new ValidationError(problems.slice(0, 5).map(({ message }) => message).join(" "));
  }
  return { versions, companies, templates, partials, specs, questions, documents, filled };
}
