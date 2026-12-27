import { ownValue } from "@/lib/own-value";
import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { ValidationError } from "@/lib/errors";
import { hideContactValues } from "@/lib/live-doc/hide-contact-values";
import { isTypedIdKey } from "@/lib/live-doc/is-typed-id-key";
import { listPrintedIds } from "@/lib/live-doc/list-printed-ids";
import type { AgreedValue } from "@/lib/live-doc/agreed-value";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Party } from "@/lib/templates/party/party-types";
import { hidesEmptyDetails } from "@/lib/templates/empty-details/hides-empty-details";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { lookupPath } from "@/lib/templates/lookup-path";
import type { Paper } from "@/lib/templates/margins/paper";
import { assertPersonRulesDecided } from "@/lib/templates/repeats/assert-person-rules-decided";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { takesSubject } from "@/lib/templates/resolutions/takes-subject";
import { isTimeKey } from "@/lib/time/is-time-key";
import { formatTimeText } from "@/lib/time/format-time-text";
import { timeKeyProblem } from "@/lib/time/time-key-problem";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { chosenAgreements } from "../agreement/chosen-agreements";
import { loadAgreedValues } from "../agreement/load-agreed-values";
import { loadLetterAgreement } from "../agreement/load-letter-agreement";
import type { AgreementPick } from "../agreement/pick-agreement";
import { findIdTargets } from "../id-numbers/find-id-targets";
import { mayPrintFullIds } from "../id-numbers/may-print-full-ids";
import { loadRunningLetterhead } from "../load-running-letterhead";
import { loadWordFill } from "../load-word-fill";
import { makeLiveItem } from "../live/make-live-item";
import type { PersonQuestionSection } from "../person-answers/person-question-types";
import { loadCompanyPeople } from "../people/load-company-people";
import { startGenerationBatchSchema } from "../schemas";
import { loadItemParts } from "../sections/load-item-parts";
import { idNumberMarks } from "../signing/seal/id-number-marks";
import { loadRecordReader } from "../sources/load-record-reader";
import { readWordRecordFields } from "../sources/read-word-record-fields";
import { workspaceMargins } from "@/server/templates/workspace-margins";
import { prepareBatch } from "./prepare-batch";
import { sealReading } from "./seal-reading";
import { settleAnswers, type SettledAnswers } from "./settle-answers";
import { withPeopleOrder } from "@/lib/live-doc/people/with-people-order";
import { tellProblem, type SetupProblem } from "./tell-problem";
import { wordQuestionsTemplate } from "./word-questions-template";

const typing = z
  .record(z.string().trim().min(1).max(100), z.string().max(5000))
  // A time box is still being typed in here: only a whole time is written the way it prints.
  .transform((values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, isTimeKey(key) && value.trim() && !timeKeyProblem(key, value) ? formatTimeText(value) : value.trim()])))
  .default({});

// What the batch is started with, for one company. open: the templates whose documents are wanted; the others count for the questions only.
const inputSchema = startGenerationBatchSchema.omit({ companyIds: true, masterValues: true, fillDefaults: true }).extend({ companyId: z.string().min(1).max(64), masterValues: typing, open: z.array(z.string().max(64)).max(20) });

// One document of the batch before it is made. live: its text with its values, or for a Word template (word) its questions alone. record: what the company's
// records say for each of their fields, also one changed for this batch. held: the sections decided by a contact this person may not see, which only
// the server can decide. asks: the shared questions no place of its text shows, because they only decide what is printed (an {{#if}}) or are written out (resolutions).
// paper: the page it prints on.
// specs: what each question of the batch is in this document, by its own template.
// title, version: the name it will have, and of which version of its template it is. read: the seal of what it was read from (sealReading). seal: of a Word file, whose text is not
// shown, of all it would be filled with; null when that cannot be told yet.
// agreed: what its agreement gives for its fields, whatever was typed instead.
// ids: marks of the ID numbers it would print in full and shows masked (idNumberMarks), so that another number behind the same mask is noticed.
export type SetupDocument = { templateId: string; title: string; version: number; read: DocumentSeal; seal: DocumentSeal | null; ids: Record<string, string>; word: boolean; specs: FieldSpec[]; live: LiveDocument; record: Record<string, string>; held: string[]; asks: string[]; resolutions: SetupResolutions | null; agreementId: string | null; agreed: Record<string, AgreedValue>; paper: Paper };

// The resolutions of a document as its card lists them, or null when its template has no place for any. problems: why one cannot be printed, by its id. takesSubject: it has a line for
// their subject. leftOut: headings of the standard clauses that its Word file cannot take in.
export type SetupResolutions = ResolutionList & { problems: Record<string, string>; takesSubject: boolean; leftOut: string[] };

export type OpenedSetup = {
  documents: SetupDocument[];
  // The templates' own field definitions, with one type for each value across the batch.
  specs: FieldSpec[];
  source: CompanySource | null;
  lists: PersonQuestionSection[];
  // Everybody on the company's record, for Add person; null when that is not known.
  everyone: Party[] | null;
  // This company's answers with the defaults filled in and without whoever is gone, to be kept with the batch.
  settled: SettledAnswers;
  // The version each template has now.
  versions: Record<string, number>;
  problems: SetupProblem[];
  // For each template that prints a service agreement: the one its document is made for, and the company's that could be.
  agreements: Record<string, Omit<AgreementPick, "problem">>;
};

// The documents one company would get, made by the same steps as the drafts (prepareBatch, loadItemParts, makeLiveItem) and kept nowhere. What would stop
// the batch is told beside them. ID numbers are masked, but for one this person typed. Someone who may not read contacts gets no value that comes from there.
export async function openSetupDocuments(ctx: Ctx, input: unknown): Promise<OpenedSetup> {
  const { companyId, open, ...args } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "generation", "create");
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const problems: SetupProblem[] = [];
  const tell = (problem: SetupProblem) => void (problems.some(({ message, templateId }) => message === problem.message && templateId === problem.templateId) || problems.push(problem));
  const batch = await prepareBatch(ctx, { ...args, companyIds: [companyId], fillDefaults: true }, tell);
  const { templates, partials } = batch;
  const [margins, letterhead] = await Promise.all([workspaceMargins(ctx), loadRunningLetterhead(ctx)]);
  const mayReadContacts = await hasPermission(ctx, "contacts", "read");
  const documents: SetupDocument[] = [];
  const agreements: OpenedSetup["agreements"] = {};
  for (const one of batch.documents) {
    if (!open.includes(one.source.id)) continue;
    const { source, configuration, master, specs, questions } = one;
    const shared = new Set(splitCompanyQuestions(specs).shared.map((spec) => spec.key));
    const about = { templateId: source.id };
    const word = isOakDocTemplate(source.contentJson);
    const page = word ? wordQuestionsTemplate(source, (await readWordRecordFields(source.contentJson)).map(({ tag }) => tag), (await loadRecordReader(ctx, companyId, true)).word) : { template: source, values: undefined };
    const parts = await loadItemParts(ctx, { configuration, since: new Date(), companyId, documentId: "", master, template: page.template, templates, partials, tell });
    if (!word && hidesEmptyDetails(source.contentJson)) await tellProblem(tell, about, async () => assertPersonRulesDecided(source.sections.map(({ attrs }) => attrs), (section) => parts.people[repeatListTag(section) ?? ""] ?? []));
    if (one.agreement) agreements[source.id] = { chosen: one.agreement.chosen, options: one.agreement.options, readable: one.agreement.readable };
    // What is missing is told (prepareBatch): nothing of it is shown before there is an agreement.
    if (one.agreement?.problem) continue;
    const agreement = one.agreement ? await tellProblem(tell, about, () => loadLetterAgreement(ctx, { contentJson: source.contentJson, decisions: parts.decisions, documentId: "", chosen: one.agreement!.chosen })) : undefined;
    if (agreement === null) continue;
    const made = await makeLiveItem(ctx, { template: page.template, partials, parts, configuration, companyId, wordValues: page.values, agreement });
    if ("refused" in made) {
      tell({ ...about, message: one.template.name + " " + made.refused });
      continue;
    }
    // Every detail of a picked person may be read from the contacts (their address too), so none of them is told.
    const picked = new Set(questions.flatMap((question) => (question.type === "person" && "person" in (ownValue(one.answers, question.key) ?? {}) ? question.details.map((detail) => detail.key) : [])));
    const secret = (key: string) => !mayReadContacts && (key.startsWith("contact.") || picked.has(key));
    const held = source.sections.flatMap(({ attrs }) => (attrs.use !== "required" && secret(wholeRule(attrs)?.field ?? "") ? [attrs.id] : []));
    const record = Object.fromEntries(made.whole.state.fieldOrder.filter((key) => isCompanyDerivedKey(key) && !secret(key)).map((key) => [key, formatTokenValue(lookupPath({ data: made.record, aliases: {} }, key)) ?? ""]));
    const given = await loadAgreedValues(ctx, one.agreement?.chosen ?? null);
    const agreed = Object.fromEntries(Object.entries(given).filter(([key]) => made.whole.state.fieldOrder.includes(key)));
    documents.push({
      templateId: source.id,
      title: one.title,
      version: source.version,
      read: sealReading({ contentJson: one.resolutions.raw, agreement: made.whole.state.agreement, agreed, clauses: one.resolutions.clauses, partials, record, labels: made.whole.state.fields, lists: batch.filled?.lists }),
      // What keeps it from being filled is told by the checks of the batch; without a seal it is shown before it goes.
      seal: word ? await loadWordFill(ctx, { companyId, documentId: "", master, template: source, specs: parts.specs, answers: parts.answers, configuration }).then(({ seal }) => seal, (err: unknown) => { if (err instanceof ValidationError) return null; throw err; }) : null,
      ids: {},
      word,
      specs,
      live: withPeopleOrder(mayReadContacts ? made.whole : hideContactValues(made.whole, picked, held), one.order),
      record,
      asks: fieldsInUse(source.uses, parts.decisions).asked.filter((key) => shared.has(key) && !Object.hasOwn(made.whole.state.fields, key)),
      held,
      resolutions: one.resolutions.list && { ...one.resolutions.list, problems: one.resolutions.problems, takesSubject: takesSubject(one.resolutions.raw), leftOut: one.resolutions.leftOut },
      agreementId: one.agreement?.chosen ?? null,
      agreed,
      paper: { pageSize: source.pageSize, margins, letterhead },
    });
  }
  const idKeys = documents.map((one) => (one.word ? [] : listPrintedIds(one.live).map(({ idKey }) => idKey).filter((key) => !isTypedIdKey(key))));
  if (idKeys.some((keys) => keys.length > 0) && (await mayPrintFullIds(ctx))) {
    const marks = idNumberMarks(await findIdTargets(ctx, [...new Set(idKeys.flat())]));
    for (const [at, one] of documents.entries()) one.ids = Object.fromEntries(Object.entries(marks).filter(([key]) => idKeys[at]!.includes(key)));
  }
  const { filled } = batch;
  if (!filled) throw new ValidationError("The answers of this batch could not be read.");
  const needed = new Set(batch.documents.flatMap(({ questions }) => questions.map((question) => question.type)));
  return {
    documents,
    specs: batch.specs,
    source: needed.size > 0 ? (filled.sources[0] ?? null) : null,
    lists: filled.lists,
    everyone: await loadCompanyPeople(ctx, companyId),
    settled: settleAnswers({ companyAnswers: filled.companyAnswers[companyId] ?? {}, people: filled.people[companyId] ?? {}, personAnswers: filled.personAnswers[companyId] ?? {}, own: chosenAgreements(args.own[companyId] ?? {}, agreements) }, problems),
    versions: batch.versions,
    problems,
    agreements,
  };
}
