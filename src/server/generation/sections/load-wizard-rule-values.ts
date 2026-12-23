import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { startGenerationBatchSchema } from "../schemas";
import { contactDetailKeys } from "../sources/contact-detail-keys";
import { loadRuleValues, type RuleValues } from "./load-rule-values";
import { resolveWizardAnswers } from "./resolve-wizard-answers";

const inputSchema = startGenerationBatchSchema.pick({ templateIds: true, companyIds: true, masterValues: true, companyAnswers: true, templateVersions: true });

// Whether a section decided by a contact is on, by company, template and section.
export type HiddenDecisions = Record<string, Record<string, Record<string, boolean>>>;
export type WizardRuleValues = { values: RuleValues; hidden: HiddenDecisions };

// What the section rules read for each chosen company, so the wizard can show which sections each document will have before anything is
// made. Worked out just as when the batch starts. It gives back only the fields a rule tests, with ID numbers masked, and only to someone
// who may read the companies. Someone who may not read contacts gets no value that comes from there: only, in hidden, whether such a section
// is on, never whether its rule or its default decided that (which would tell that the detail is blank).
export async function loadWizardRuleValues(ctx: Ctx, input: unknown): Promise<WizardRuleValues> {
  const args = parseOrThrow(inputSchema, input);
  const { templates, specs, companies } = await resolveWizardAnswers(ctx, args);
  const values = await loadRuleValues(ctx, { templates, specs, master: args.masterValues, companies });
  if (await hasPermission(ctx, "contacts", "read")) return { values, hidden: {} };
  const hidden: HiddenDecisions = {};
  for (const [companyId, own] of Object.entries(values)) {
    const picked = new Set(Object.entries(args.companyAnswers[companyId] ?? {}).flatMap(([key, answer]) => ("person" in answer ? contactDetailKeys(key) : [])));
    const secret = (key: string | undefined) => key !== undefined && (key.startsWith("contact.") || picked.has(key));
    for (const { id, sections } of templates) {
      const read = own[id];
      const decided = sections.filter(({ attrs }) => attrs.use !== "required" && secret(wholeRule(attrs)?.field));
      if (!read || decided.length === 0) continue;
      (hidden[companyId] ??= {})[id] = Object.fromEntries(decideSections(decided, { values: read }).map((one) => [one.id, one.on]));
      own[id] = Object.fromEntries(Object.entries(read).filter(([key]) => !secret(key)));
    }
  }
  return { values, hidden };
}
