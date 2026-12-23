import type { Ctx } from "@/lib/ctx/types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { decideSections, type SectionDecision, type SectionTicks } from "@/lib/templates/sections/decide-sections";
import type { BatchTemplate } from "./load-batch-templates";
import { loadRuleValues } from "./load-rule-values";

// Which sections one company's document has. person and batch are the ticks; nothing is read for a rule that a tick already overrules.
export async function decideItemSections(
  ctx: Ctx,
  input: {
    template: Pick<BatchTemplate, "id" | "uses" | "sections">;
    companyId: string;
    person?: SectionTicks;
    batch?: SectionTicks;
    specs: readonly FieldSpec[];
    master: Readonly<Record<string, string>>;
    answers: Readonly<Record<string, string>>;
    /** The company record's values changed for this batch, as they print. */
    record?: Readonly<Record<string, string>>;
  },
): Promise<SectionDecision[]> {
  const { template, companyId, person = {}, batch = {} } = input;
  const open = template.sections.filter(({ attrs: { id } }) => !Object.hasOwn(person, id) && !Object.hasOwn(batch, id));
  const values = await loadRuleValues(ctx, { templates: [{ ...template, sections: open }], specs: input.specs, master: input.master, companies: [{ id: companyId, answers: input.answers, record: input.record }] });
  return decideSections(template.sections, { person, batch, values: values[companyId]?.[template.id] ?? {} });
}
