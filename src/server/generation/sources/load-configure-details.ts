import { z } from "zod";
import { mapWithLimit } from "@/lib/async/map-with-limit";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { fieldLooksByKey } from "@/lib/templates/field-look/field-looks-by-key";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "../schemas";
import { resolveWizardAnswers } from "../sections/resolve-wizard-answers";
import { loadRecordReader } from "./load-record-reader";
import { readWordRecordFields } from "./read-word-record-fields";
import { recordValues, type RecordValue } from "./record-values";

// Each company takes about a dozen queries, so a batch of 25 must not take every database connection.
const COMPANIES_AT_ONCE = 5;

const inputSchema = startGenerationBatchSchema.pick({ templateIds: true, companyIds: true, companyAnswers: true, templateVersions: true }).extend({
  // Each document of the batch: the financial year it is about (documentYearEnd) and the record fields and lists it prints. A Word template's
  // file says what it prints, so its keys are not read.
  documents: z.array(z.object({ companyId: z.string().max(64), templateId: z.string().max(64).optional(), yearEnd: z.iso.date().nullish(), keys: z.array(z.string().max(200)).max(200) })).max(500),
});

export type ConfigureDetails = Record<string, { missing: string[]; people: Record<string, string>; record: RecordValue[] }>;

// What the Configure step tells about each chosen company before anything is made. record: the fields of its record that its documents
// print, each as it will print. missing: those that have no value, so they would be marked blanks. people: the other details of the people
// picked for it, by field, ID numbers masked. Someone who may not read contacts gets nothing that comes from there.
export async function loadConfigureDetails(ctx: Ctx, input: unknown): Promise<ConfigureDetails> {
  const args = parseOrThrow(inputSchema, input);
  const { templates, questions, companies } = await resolveWizardAnswers(ctx, args);
  const mayReadContacts = await hasPermission(ctx, "contacts", "read");
  const details = new Set(mayReadContacts ? questions.flatMap((question) => (question.type === "person" ? question.details.map(({ key }) => key) : [])) : []);
  // Each Word file is read once, however many companies the batch has.
  const words = new Map(await Promise.all(templates.filter(({ contentJson }) => isOakDocTemplate(contentJson)).map(async ({ id, contentJson }) => [id, await readWordRecordFields(contentJson)] as const)));
  const looks = new Map(templates.filter(({ id }) => !words.has(id)).map(({ id, contentJson }) => [id, fieldLooksByKey(contentJson)]));
  const found = await mapWithLimit(companies, COMPANIES_AT_ONCE, async ({ id, answers }): Promise<[string, ConfigureDetails[string]]> => {
    const documents = args.documents
      .filter((one) => one.companyId === id)
      .map(({ templateId = "", yearEnd, keys }) => ({ template: templates.find((one) => one.id === templateId)?.name ?? "", yearEnd, keys, looks: looks.get(templateId), word: words.get(templateId) ?? null }));
    const people = Object.fromEntries(Object.entries(answers).filter(([key]) => details.has(key)));
    if (documents.length === 0) return [id, { missing: [], people, record: [] }];
    const reader = await loadRecordReader(ctx, id, documents.some(({ word }) => word !== null));
    return [id, { ...recordValues(documents, reader, mayReadContacts), people }];
  });
  return Object.fromEntries(found);
}
