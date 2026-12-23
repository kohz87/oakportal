import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs } from "./oak-node-schemas";
import { storedRuleValue } from "./stored-rule-value";

// A person's ticks by section id. A section that is not named was not touched.
export type SectionTicks = Readonly<Record<string, boolean>>;

export type SectionDecision =
  | { id: string; on: true; by: "required" }
  // askField: the field the rule tests has no value yet, so the default stands in and the field is still a question. hidden: a contact this
  // person may not see decides it, so only the outcome is told.
  | { id: string; on: boolean; by: "person" | "batch" | "rule" | "default"; askField: string | null; hidden?: true };

export type DecideInput = {
  // The ticks for this one company, then those for the whole batch.
  person?: SectionTicks;
  batch?: SectionTicks;
  // The printed text of the fields the rules test, by key (section-rule-values.ts). A blank or missing one has no value.
  values: Readonly<Record<string, string>>;
};

// Which sections a document has, and why. The first that applies wins: required, the person's tick for this company, their tick for the
// batch, the rule, the default. Ticks for sections that are required or not in the list change nothing. A field stored as a code (the entity
// type) is compared by its code, as in a Word template; a rule or a value that has the printed words means the same. A rule per person (person-rule.ts) says for whom a section prints, never whether, so it is not read here.
export function decideSections(sections: readonly { attrs: SectionAttrs }[], { person = {}, batch = {}, values }: DecideInput): SectionDecision[] {
  return sections.map(({ attrs }): SectionDecision => {
    const { id, use } = attrs;
    if (use === "required") return { id, on: true, by: "required" };
    const rule = wholeRule(attrs);
    const answer = rule && Object.hasOwn(values, rule.field) ? (values[rule.field] ?? "") : "";
    const answered = answer.trim() !== "";
    const askField = rule && !answered ? rule.field : null;
    if (Object.hasOwn(person, id)) return { id, on: person[id] === true, by: "person", askField };
    if (Object.hasOwn(batch, id)) return { id, on: batch[id] === true, by: "batch", askField };
    if (rule && answered) {
      const { field, op: operator } = rule;
      const wanted = rule.op === "truthy" ? {} : { value: storedRuleValue(field, rule.value) };
      return { id, on: evaluateCondition({ field, operator, ...wanted }, { [field]: storedRuleValue(field, answer) }), by: "rule", askField };
    }
    return { id, on: use === "on", by: "default", askField };
  });
}
