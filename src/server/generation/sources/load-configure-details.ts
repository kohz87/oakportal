import { z } from "zod";
import { mapWithLimit } from "@/lib/async/map-with-limit";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findMissingPlaceholders } from "../find-missing-placeholders";
import { loadTemplateData } from "../load-template-data";
import { startGenerationBatchSchema } from "../schemas";
import { resolveWizardAnswers } from "../sections/resolve-wizard-answers";

// Each company takes about a dozen queries, so a batch of 25 must not take every database connection.
const COMPANIES_AT_ONCE = 5;

const inputSchema = startGenerationBatchSchema.pick({ templateIds: true, companyIds: true, companyAnswers: true, templateVersions: true }).extend({
  // Each document of the batch: the financial year it is about (documentYearEnd) and the record fields it prints.
  documents: z.array(z.object({ companyId: z.string().max(64), yearEnd: z.iso.date().nullish(), keys: z.array(z.string().max(200)).max(200) })).max(500),
});

export type ConfigureDetails = Record<string, { missing: string[]; people: Record<string, string> }>;

// What the Configure step tells about each chosen company before anything is made. missing: the record fields its documents print that have
// no value, so they would be marked blanks. people: the other details of the people picked for it, by field, ID numbers masked; none for
// someone who may not read contacts, because a detail may come from there.
export async function loadConfigureDetails(ctx: Ctx, input: unknown): Promise<ConfigureDetails> {
  const args = parseOrThrow(inputSchema, input);
  const { questions, companies } = await resolveWizardAnswers(ctx, args);
  const details = new Set((await hasPermission(ctx, "contacts", "read")) ? questions.flatMap((question) => (question.type === "person" ? question.details.map(({ key }) => key) : [])) : []);
  const found = await mapWithLimit(companies, COMPANIES_AT_ONCE, async ({ id, answers }): Promise<[string, ConfigureDetails[string]]> => {
    const records = new Map<string, Awaited<ReturnType<typeof loadTemplateData>>>();
    const missing = new Set<string>();
    for (const { yearEnd, keys } of args.documents.filter((one) => one.companyId === id)) {
      const record = records.get(String(yearEnd)) ?? (await loadTemplateData(ctx, id, yearEnd));
      records.set(String(yearEnd), record);
      findMissingPlaceholders(keys.filter((key) => PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key)), record).forEach((key) => missing.add(key));
    }
    return [id, { missing: [...missing], people: Object.fromEntries(Object.entries(answers).filter(([key]) => details.has(key))) }];
  });
  return Object.fromEntries(found);
}
