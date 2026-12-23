import type { Ctx } from "@/lib/ctx/types";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { withRecordChanges } from "@/lib/templates/record-fields/with-record-changes";
import type { DecideInput } from "@/lib/templates/sections/decide-sections";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { certainFieldKeys } from "@/lib/templates/sections/certain-field-keys";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import { loadTemplateData } from "../load-template-data";
import { withMasterValues } from "../with-master-values";
import type { BatchTemplate } from "./load-batch-templates";

export type RuleValues = Record<string, Record<string, DecideInput["values"]>>;

// What the section rules of each template read for each company, by company then template: the batch's typed values as they print, the
// company's own answers, and its record with the values changed for this batch (record). ID numbers are masked. A record is read only when a rule tests one of its fields. Directors' fees
// are those of the year end asked for in text that always prints: a year end that only an optional section asks for could be switched off
// by the very rule that reads it.
export async function loadRuleValues(
  ctx: Ctx,
  input: {
    templates: readonly Pick<BatchTemplate, "id" | "uses" | "sections">[];
    specs: readonly FieldSpec[];
    master: Readonly<Record<string, string>>;
    companies: readonly { id: string; answers: Readonly<Record<string, string>>; record?: Readonly<Record<string, string>> }[];
  },
): Promise<RuleValues> {
  const typed = formatFieldValues(input.master, input.specs).values;
  const result: RuleValues = {};
  for (const company of input.companies) {
    const records = new Map<string, Awaited<ReturnType<typeof loadTemplateData>>>();
    for (const template of input.templates) {
      const ruled = template.sections.filter(({ attrs }) => attrs.use !== "required" && wholeRule(attrs));
      if (ruled.length === 0) continue;
      let record = {};
      if (ruled.some(({ attrs }) => attrs.rule && isCompanyDerivedKey(attrs.rule.field))) {
        const certain = certainFieldKeys(template.uses, template.sections);
        const yearEnd = documentYearEnd(input.specs.filter((spec) => certain.includes(spec.key)), input.master);
        const known = records.get(String(yearEnd)) ?? withRecordChanges(await loadTemplateData(ctx, company.id, yearEnd), company.record ?? {});
        records.set(String(yearEnd), known);
        record = known;
      }
      (result[company.id] ??= {})[template.id] = sectionRuleValues(ruled, withMasterValues({ ...typed, ...company.answers }, record));
    }
  }
  return result;
}
