import type { Ctx } from "@/lib/ctx/types";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { decideItemSections } from "@/server/generation/sections/decide-item-sections";
import { loadBatchTemplates } from "@/server/generation/sections/load-batch-templates";
import { batchQuestions } from "@/server/generation/sources/batch-questions";

// Which of the values with no answer the documents would print for this company. One that only a section left out uses does not hold the
// step up. The rules and defaults decide the sections, because an automation gives no ticks.
export async function printedMissingKeys(ctx: Ctx, input: { missing: readonly string[]; templateIds: readonly string[]; companyId: string; values: Readonly<Record<string, string>> }): Promise<string[]> {
  if (input.missing.length === 0) return [];
  const { templates } = await loadBatchTemplates(ctx, input.templateIds.map((id) => ({ id, version: null })));
  const { specs } = batchQuestions(templates);
  const printed = await Promise.all(
    templates.map(async (template) => fieldsInUse(template.uses, await decideItemSections(ctx, { template, companyId: input.companyId, specs, master: input.values, answers: {} })).printed),
  );
  return input.missing.filter((key) => printed.some((keys) => keys.includes(key)));
}
