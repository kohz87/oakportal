import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs } from "./oak-node-schemas";
import { headIds } from "./parts/head-ids";
import { ownRule } from "./parts/own-rule";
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
// A part of a numbered section (parts/head-ids.ts) never prints without its heading: it is as the heading is, unless a rule of its own takes it out. A document from before the two were one section may have switched them apart; there they are two (parts/keep-old-switches.ts).
export function decideSections(sections: readonly { attrs: SectionAttrs }[], { person = {}, batch = {}, values }: DecideInput): SectionDecision[] {
  const heads = headIds(sections.map(({ attrs }) => attrs));
  const isPart = (id: string) => heads.get(id) !== id;
  const tick = (ticks: SectionTicks, id: string): boolean | null => (Object.hasOwn(ticks, id) ? ticks[id] === true : null);
  const decide = (attrs: SectionAttrs): SectionDecision => {
    const { id, use } = attrs;
    if (use === "required") return { id, on: true, by: "required" };
    const rule = wholeRule(attrs);
    const answer = rule && Object.hasOwn(values, rule.field) ? (values[rule.field] ?? "") : "";
    const answered = answer.trim() !== "";
    const askField = rule && !answered ? rule.field : null;
    const [own, all] = [tick(person, id), tick(batch, id)];
    if (own !== null) return { id, on: own, by: "person", askField };
    if (all !== null) return { id, on: all, by: "batch", askField };
    if (rule && answered) {
      const { field, op: operator } = rule;
      const wanted = rule.op === "truthy" ? {} : { value: storedRuleValue(field, rule.value) };
      return { id, on: evaluateCondition({ field, operator, ...wanted }, { [field]: storedRuleValue(field, answer) }), by: "rule", askField };
    }
    return { id, on: use === "on", by: "default", askField };
  };
  const tops = new Map(sections.flatMap(({ attrs }) => (isPart(attrs.id) ? [] : [[attrs.id, decide(attrs)] as const])));
  return sections.map(({ attrs }): SectionDecision => {
    const { id } = attrs;
    if (!isPart(id)) return tops.get(id)!;
    const top = tops.get(heads.get(id)!)!;
    const isOn = top.on;
    if (attrs.use === "required" && isOn) return { id, on: true, by: "required" };
    const own = ownRule(attrs) ? decide(attrs) : null;
    if (own && isOn && own.by !== "required") return own;
    // Who switched the heading switched what is under it.
    return { id, on: isOn, by: top.by === "required" ? "default" : top.by, askField: own && own.by !== "required" ? own.askField : null };
  });
}
