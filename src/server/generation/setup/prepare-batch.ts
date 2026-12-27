import { ownValue } from "@/lib/own-value";
import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { questionsInUse } from "@/lib/templates/company-answers/questions-in-use";
import { withDefaultAnswers } from "@/lib/templates/company-answers/with-default-answers";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { inPeopleOrder } from "@/lib/live-doc/people/in-people-order";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { sameKind } from "@/lib/templates/own-fields/same-kind";
import { withUsualValues } from "@/lib/templates/own-fields/with-usual-values";
import type { PartialMap } from "@/lib/templates/render-types";
import { decideSections, type SectionDecision } from "@/lib/templates/sections/decide-sections";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { batchFieldSpecs } from "../batch-field-specs";
import { loadGenerationCompanies } from "../load-generation-companies";
import { planBatchItems, type PlanCompany, type PlannedItem } from "../plan-batch-items";
import type { startGenerationBatchSchema } from "../schemas";
import { checkSectionTicks } from "../sections/check-section-ticks";
import { keepAskedAnswers } from "../sections/keep-asked-answers";
import { pickAgreement, type AgreementPick } from "../agreement/pick-agreement";
import { withChosenAgreement } from "../agreement/with-chosen-agreement";
import { documentTemplate, type DocumentTemplate } from "../resolutions/document-template";
import { refuseLostResolutions } from "../resolutions/refuse-lost-resolutions";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { loadPickedTemplates } from "../sections/load-picked-templates";
import { loadRuleValues, type RuleValues } from "../sections/load-rule-values";
import { documentSpecs } from "../sources/document-specs";
import { batchQuestions } from "../sources/batch-questions";
import { changeableRecordKeys } from "../sources/changeable-record-keys";
import { resolveCompanyAnswers } from "../sources/resolve-company-answers";
import { checkSetupAnswers } from "./check-setup-answers";
import { checkSetupPicks } from "./check-setup-picks";
import { fillSetupDefaults, type FilledSetup } from "./fill-setup-defaults";
import type { OwnDocumentAnswers } from "./own-answers-schema";
import { setupListProblems } from "./setup-list-problems";
import type { SetupProblem, TellProblem } from "./tell-problem";

export type BatchArgs = Omit<z.output<typeof startGenerationBatchSchema>, "people"> & { people?: Record<string, Record<string, string[]>> };

// One document of a batch before it is made: its template as the page showed it, its sections, the values typed for it, and what its batch item
// keeps, from which it is made now or again later.
export type PreparedDocument = PlannedItem & {
  source: BatchTemplate;
  // What each of its questions is, in its own template (document-specs.ts), and those answered with a person or a fee.
  specs: FieldSpec[];
  questions: CompanyQuestion[];
  // Its resolutions, or null when its template has no place for any; what each clause of them says, and what is wrong with one, by its id. raw: the template's text without them.
  resolutions: Pick<DocumentTemplate, "list" | "leftOut" | "clauses" | "problems"> & { raw: unknown };
  decisions: SectionDecision[];
  master: Record<string, string>;
  answers: Record<string, StoredCompanyAnswer>;
  picks: Record<string, string[]> | null;
  // Where everybody of its lists stands, also whoever is switched off, for the lists somebody ordered.
  order: Record<string, string[]>;
  configuration: Record<string, unknown>;
  // The agreement it is made for; null when its template prints none.
  agreement: AgreementPick | null;
};

export type PreparedBatch = {
  // The shared values, as they were given.
  masterValues: Record<string, string>;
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
  const { plans, templates: picked, partials: clauses, versions } = await loadPickedTemplates(ctx, templateIds, args.templateVersions);
  const companies = await loadGenerationCompanies(ctx, companyIds);
  if (companies.length === 0) throw new ValidationError("Choose at least one company.");
  const ownOf = (companyId: string, templateId: string): OwnDocumentAnswers | undefined => args.own[companyId]?.[templateId];
  // Each document has a template of its own from here on: with its resolutions in it.
  const sources = new Map<string, DocumentTemplate>();
  for (const { id } of companies) for (const template of picked) {
    const mine = ownOf(id, template.id);
    sources.set(id + "|" + template.id, await documentTemplate(ctx, { template, own: mine?.resolutions, sections: mine?.sections, master: { ...args.masterValues, ...mine?.masterValues }, preset: template.resolutionPreset, partials: clauses, ticks: { ...args.sections.batch[template.id], ...args.sections.companies[id]?.[template.id] } }, tell));
  }
  for (const { id } of companies) refuseLostResolutions(picked.map((template) => ({ template, made: sources.get(id + "|" + template.id)!, mine: ownOf(id, template.id) })), args.masterValues, tell);
  const templatesRaw = new Map(picked.map((template) => [template.id, template.contentJson]));
  const templatesOf = (companyId: string) => picked.flatMap((template) => sources.get(companyId + "|" + template.id)?.template ?? []);
  // Those of one template that read alike count once.
  const templates = [...new Map(companies.flatMap(({ id }) => templatesOf(id)).map((template) => [template.id + JSON.stringify(template.sections.map(({ attrs }) => attrs.id)), template])).values()];
  await checkSectionTicks(ctx, { ticks: args.sections, companyIds, templates: [...picked, ...templates] }, tell);
  const partials: PartialMap = new Map([...sources.values()].flatMap((one) => [...one.partials]));
  const { specs, questions } = batchQuestions(templates);
  const { masterValues } = args;
  // Each document asks for its own template's fields (document-specs.ts), so its person and fee questions too are its own.
  const specsOf = new Map([...sources].map(([at, { template }]) => [at, documentSpecs(specs, template)]));
  const allQuestions = [...questions, ...[...specsOf.values()].flatMap((mine) => splitCompanyQuestions(mine).questions)];
  const given = { companyAnswers: args.companyAnswers, people: args.people ?? {}, personAnswers: args.personAnswers };
  const filled = args.fillDefaults ? await fillSetupDefaults(ctx, { answers: given, templates, partials, companies, questions, offered: allQuestions }) : null;
  const people = filled?.people ?? args.people;
  const personAnswers = filled?.personAnswers ?? args.personAnswers;
  // About a person this document has answers for, those stand alone.
  const answersAbout = (companyId: string, templateId: string): OakDocPersonAnswers => {
    const shared = personAnswers[companyId] ?? {};
    return { ...shared, ...Object.fromEntries(Object.entries(ownOf(companyId, templateId)?.personAnswers ?? {}).map(([tag, people]) => [tag, { ...shared[tag], ...people }])) };
  };
  const own = Object.entries(args.own).flatMap(([companyId, list]) => Object.entries(list).map(([templateId, answers]) => ({ companyId, templateId, answers })));
  if (own.some(({ companyId, templateId }) => !companyIds.includes(companyId) || !templateIds.includes(templateId))) throw new ValidationError("An answer is for a document that is not in this batch.");

  const picks: Record<string, Record<string, string[]>> = {};
  for (const [companyId, lists] of Object.entries(people ?? {})) picks[companyId] = await checkSetupPicks(ctx, { companyId, companyIds, picks: lists }, tell);

  const companyAnswers = filled?.companyAnswers ?? args.companyAnswers;
  if (Object.keys(companyAnswers).some((id) => !companyIds.includes(id))) throw new ValidationError("A chosen company is not in this batch.");
  const recordKeys = await changeableRecordKeys(templates, { ...companyAnswers, ...Object.fromEntries(own.map(({ answers }, i) => ["own " + i, answers.companyAnswers ?? {}])) });
  const anyRecordKey = new Set([...recordKeys.values()].flatMap((keys) => [...keys]));
  // The page keeps what was answered for a document that was taken out of the batch again: nobody asks that now. From anyone else it is a mistake, and refused.
  const asked = (answers: BatchArgs["companyAnswers"][string]) => (args.fillDefaults ? Object.fromEntries(Object.entries(answers).filter(([key]) => anyRecordKey.has(key) || allQuestions.some((question) => question.key === key))) : answers);
  // What is wrong with an answer waits until it is known which questions each document asks (refuse). A choice that is gone is told at once.
  type Given = { companyId: string; answers: BatchArgs["companyAnswers"][string]; questions: typeof questions; templateId?: string };
  const waiting: { given: Given; problem: SetupProblem }[] = [];
  const check = (companyId: string, answers: BatchArgs["companyAnswers"][string], templateId?: string, mine = questions) => {
    const given: Given = { companyId, answers: asked(answers), questions: mine, templateId };
    return checkSetupAnswers(ctx, { ...given, recordKeys: anyRecordKey }, (problem) => (tell && problem.gone ? tell(problem) : void waiting.push({ given, problem })));
  };
  const resolve = async (companyId: string, answers: Answers, mine = questions) => {
    const { values, record } = await resolveCompanyAnswers(ctx, { companyId, answers, questions: mine, since: new Date() });
    return { id: companyId, answers: values, record: record.values };
  };
  const checked = new Map<string, Answers>();
  for (const [companyId, answers] of Object.entries(companyAnswers)) checked.set(companyId, await check(companyId, answers));
  const resolved = await Promise.all(companyIds.map((id) => resolve(id, checked.get(id) ?? {})));
  const ruleValues: RuleValues = {};
  for (const company of resolved) Object.assign(ruleValues, await loadRuleValues(ctx, { templates: templatesOf(company.id), specs, master: masterValues, companies: [company] }));

  const plan: { document: Omit<PreparedDocument, "configuration">; asked: string[]; mine?: OwnDocumentAnswers; ownValues: Record<string, string>; isApart: boolean }[] = [];
  for (const planned of planBatchItems(plans, companies, new Date())) {
    const { id: companyId } = planned.company;
    const from = sources.get(companyId + "|" + planned.template.id);
    if (!from) continue;
    const { template: source, list, leftOut, clauses: read, problems } = from;
    const mine = own.find((one) => one.companyId === companyId && one.templateId === source.id)?.answers;
    const mySpecs = specsOf.get(companyId + "|" + source.id)!;
    const { questions: myQuestions } = splitCompanyQuestions(mySpecs);
    // One answer stands for two templates only where both ask for the same kind of thing under the key; else this document answers for itself.
    const other = new Set(mySpecs.flatMap((spec, i) => (sameKind(spec, specs[i]!) ? [] : [spec.key])));
    const shared = Object.fromEntries(Object.entries(checked.get(companyId) ?? {}).filter(([key]) => !other.has(key)));
    // An engagement letter that is started from its agreement is not linked to it yet, so only the page's documents are asked for one here.
    const agreement = args.fillDefaults ? await pickAgreement(ctx, { template: { name: planned.template.name, contentJson: source.contentJson }, companyId, companyName: planned.company.name, wanted: mine?.agreementId }) : null;
    const typed = withUsualValues(from.master, mySpecs, mine?.masterValues);
    // The usual answers are kept with the document: another template of the batch may have another one.
    const ownValues = { ...Object.fromEntries(Object.entries(typed).filter(([key, value]) => ownValue(from.master, key) !== value)), ...mine?.masterValues };
    const master = await withChosenAgreement(ctx, typed, agreement?.chosen ?? null);
    let values = ruleValues[companyId]?.[source.id] ?? {};
    let answers = shared;
    if (mine || agreement?.chosen || other.size > 0 || Object.keys(ownValues).length > 0) {
      // An answer given here stands in for the shared one, "nothing on purpose" too.
      const given = mine?.companyAnswers ?? {};
      const instead = filled ? (withDefaultAnswers({ [companyId]: given }, myQuestions.filter(({ key }) => other.has(key)), filled.sources)[companyId] ?? given) : given;
      answers = { ...Object.fromEntries(Object.entries(shared).filter(([key]) => !Object.hasOwn(instead, key))), ...(await check(companyId, instead, source.id, myQuestions)) };
      values = (await loadRuleValues(ctx, { templates: [source], specs: mySpecs, master, companies: [await resolve(companyId, answers, myQuestions)] }))[companyId]?.[source.id] ?? {};
    }
    const { batch, companies: ticked } = args.sections;
    const decisions = decideSections(source.sections, { person: { ...Object.fromEntries(from.off.map((id) => [id, false])), ...ticked[companyId]?.[source.id] }, batch: batch[source.id], values });
    // The page keeps who was chosen for a list its text does not have any more: nobody prints it, so nobody of it is told or refused.
    const listed = (tag: string) => !filled || (isAgreementRepeat(listRepeat(tag)) && source.sections.some(({ attrs }) => repeatListTag(attrs) === tag)) || filled.lists.some((list) => list.section === tag && list.usedBy.some((use) => use.templateId === source.id));
    const ownPicks = mine?.people && (await checkSetupPicks(ctx, { companyId, companyIds, picks: Object.fromEntries(Object.entries(mine.people).filter(([tag]) => listed(tag))), templateId: source.id }, tell));
    if (agreement?.problem) {
      if (!tell) throw new ValidationError(agreement.problem);
      tell({ templateId: source.id, message: agreement.problem });
    }
    const document = { ...planned, agreement, source, specs: mySpecs, questions: myQuestions, resolutions: { list, leftOut, clauses: read, problems, raw: templatesRaw.get(source.id) }, decisions, master, answers, picks: people || ownPicks ? Object.fromEntries(Object.entries({ ...picks[companyId], ...ownPicks }).map(([tag, keys]) => [tag, inPeopleOrder(keys, mine?.peopleOrder?.[tag] ?? [])])) : null, order: mine?.peopleOrder ?? {} };
    plan.push({ document, asked: fieldsInUse(source.uses, decisions).asked, mine, ownValues, isApart: mine !== undefined || other.size > 0 });
  }
  // An answer nobody is asked for now, as its section is off, prints nothing and stops nothing.
  for (const { given, problem } of waiting) {
    const key = problem.key!;
    const isKnown = anyRecordKey.has(key) || given.questions.some((question) => question.key === key);
    const isAsked = plan.some(({ document, asked: keys }) => {
      if (document.company.id !== given.companyId || document.source.id !== (given.templateId ?? document.source.id)) return false;
      const all = new Set([...keys, ...(isOakDocTemplate(document.source.contentJson) ? (recordKeys.get(document.source.id) ?? []) : [])]);
      return all.has(key) || questionsInUse(given.questions, all).some((question) => question.key === key);
    });
    if (isKnown && !isAsked) continue;
    if (tell) tell(problem);
    else await checkSetupAnswers(ctx, { ...given, answers: { [key]: given.answers[key]! }, recordKeys: anyRecordKey });
  }
  // A value must suit the type its template sets or stores (a date must be a date). A type only guessed from the name never refuses, and
  // neither does a value that only sections left out would use.
  if (!tell) {
    const known = batchFieldSpecs(templates, null);
    for (const { document, ownValues, asked } of plan) {
      const shown = { ...masterValues, ...ownValues };
      const keys = new Set(asked);
      for (const spec of documentSpecs(known, document.source)) {
        const problem = keys.has(spec.key) ? fieldValueProblem(spec, ownValue(shown, spec.key) ?? "") : null;
        if (problem) throw new ValidationError(spec.label + ": " + problem, { masterValues: [spec.label + ": " + problem] });
      }
    }
  }
  const askedBy = plan.map(({ document: { company, source }, asked }) => ({ companyId: company.id, asked: isOakDocTemplate(source.contentJson) ? [...asked, ...(recordKeys.get(source.id) ?? [])] : asked }));
  const kept = keepAskedAnswers(Object.fromEntries(checked), questions, askedBy);
  const documents = plan.map(({ document, mine, ownValues, isApart }): PreparedDocument => {
    const { company, template, decisions } = document;
    const answers = (isApart ? keepAskedAnswers({ [company.id]: document.answers }, document.questions, askedBy) : kept)[company.id];
    return {
      ...document,
      answers: answers ?? {},
      configuration: {
        companyName: company.name,
        templateName: template.name,
        ...(personAnswers[company.id] || mine?.personAnswers ? { personAnswers: answersAbout(company.id, template.id) } : {}),
        ...(answers ? { companyAnswers: answers } : {}),
        // Which sections this document has and why, so making it later, or again, gives the same ones.
        ...(decisions.length > 0 ? { sections: decisions.map(({ id, on, by }) => ({ id, on, by })) } : {}),
        ...(document.picks ? { people: document.picks, peopleBy: "record" } : {}),
        ...(document.agreement?.chosen ? { agreementId: document.agreement.chosen } : {}),
        // What its resolutions are, so making it later, or again, gives the same ones.
        ...(document.resolutions.list ? { resolutions: document.resolutions.list } : {}),
        // The order of its sections and those added to it, for the same reason.
        ...(mine?.sections ? { arrangement: mine.sections } : {}),
        // The shared values typed for this document only, and its usual answers.
        ...(mine?.masterValues || Object.keys(ownValues).length > 0 ? { ownValues } : {}),
      },
    };
  });
  if (filled) {
    const problems = await setupListProblems(ctx, { filled, documents, answersOf: ({ company, source }) => answersAbout(company.id, source.id) });
    if (tell) problems.forEach(({ key, templateId, message }) => tell({ key, templateId, message }));
    else if (problems.length > 0) throw new ValidationError([...new Set(problems.map(({ message }) => message))].slice(0, 5).join(" "));
  }
  return { masterValues, versions, companies, templates, partials, specs, questions, documents, filled };
}
