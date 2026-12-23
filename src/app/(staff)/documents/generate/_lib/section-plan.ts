import { decideSections, type SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import { fieldsInUse } from "@/lib/templates/sections/fields-in-use";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { RuleValues } from "@/server/generation/sections/load-rule-values";
import type { HiddenDecisions } from "@/server/generation/sections/load-wizard-rule-values";
import type { WizardTemplate } from "./wizard-types";

// One document of the batch: which sections it has and why, the fields in its text, and the fields it asks for.
export type DocumentPlan = { template: WizardTemplate; companyId: string; decisions: SectionDecision[]; printed: string[]; asked: string[] };

// What each document of the batch will have, worked out as the server does when the batch starts. shared: every value asked once for the
// batch, as it prints (a blank one too), so typing an answer changes the sections at once. loaded: what the rules read from the companies'
// records and own answers. hidden: what the server decided on a contact this person may not see; a tick still wins.
export function sectionPlan(input: { templates: readonly WizardTemplate[]; companyIds: readonly string[]; ticks: BatchSectionTicks; shared: Readonly<Record<string, string>>; loaded: RuleValues; hidden?: HiddenDecisions }): DocumentPlan[] {
  const { ticks, shared } = input;
  return input.companyIds.flatMap((companyId) =>
    input.templates.map((template): DocumentPlan => {
      const { sections = [], uses } = template;
      if (!uses) return { template, companyId, decisions: [], printed: template.placeholderKeys, asked: template.placeholderKeys };
      const own = Object.entries(input.loaded[companyId]?.[template.id] ?? {}).filter(([key]) => !Object.hasOwn(shared, key));
      const values = { ...Object.fromEntries(own), ...sectionRuleValues(sections, shared) };
      const secret = input.hidden?.[companyId]?.[template.id] ?? {};
      const decisions = decideSections(sections, { person: ticks.companies[companyId]?.[template.id], batch: ticks.batch[template.id], values }).map((one): SectionDecision => {
        if (one.by === "required" || !Object.hasOwn(secret, one.id)) return one;
        return one.by === "person" || one.by === "batch" ? { ...one, askField: null } : { id: one.id, on: secret[one.id] === true, by: "rule", askField: null, hidden: true };
      });
      return { template, companyId, decisions, ...fieldsInUse(uses, decisions) };
    }),
  );
}
