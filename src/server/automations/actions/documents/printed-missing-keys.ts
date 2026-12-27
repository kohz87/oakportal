import type { Ctx } from "@/lib/ctx/types";
import { withUsualValues } from "@/lib/templates/own-fields/with-usual-values";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { decideItemSections } from "@/server/generation/sections/decide-item-sections";
import { loadBatchTemplates } from "@/server/generation/sections/load-batch-templates";
import { documentTemplate } from "@/server/generation/resolutions/document-template";
import { batchQuestions } from "@/server/generation/sources/batch-questions";
import { documentSpecs } from "@/server/generation/sources/document-specs";

// Which of the values with no answer the documents would print for this company. One that only a section left out uses does not hold the
// step up, and neither does one that may stay blank or has a usual answer. The rules and defaults decide the sections, because an automation gives no ticks.
export async function printedMissingKeys(ctx: Ctx, input: { missing: readonly string[]; templateIds: readonly string[]; companyId: string; values: Readonly<Record<string, string>> }): Promise<string[]> {
  if (input.missing.length === 0) return [];
  const { templates: stored, partials } = await loadBatchTemplates(ctx, input.templateIds.map((id) => ({ id, version: null })));
  // With the resolutions each will have; what is wrong with one is said when the document is made. Where their text was to come from an answer nobody gave, the template's own
  // never stand in for it.
  const noText = input.missing.includes(RESOLUTIONS_TEXT_KEY);
  const templates = (await Promise.all(stored.map((template) => documentTemplate(ctx, { template, master: input.values, preset: noText ? null : template.resolutionPreset, partials }, () => undefined)))).map((one) => one.template);
  const { specs } = batchQuestions(templates);
  const printed = await Promise.all(
    templates.map(async (template) => {
      const mine = documentSpecs(specs, template);
      const { printed: keys } = fieldsInUse(template.uses, await decideItemSections(ctx, { template, companyId: input.companyId, specs: mine, master: withUsualValues(input.values, mine), answers: {} }));
      return keys.filter((key) => !mine.some((spec) => spec.key === key && (spec.optional || spec.usual)));
    }),
  );
  return input.missing.filter((key) => printed.some((keys) => keys.includes(key)));
}
