import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FieldType } from "@/lib/templates/fields/field-spec";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { listSections } from "@/lib/templates/sections/list-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { prepareTemplateWrite } from "@/server/templates/prepare-template-write";
import { masterPayload } from "./master-payload";

type Use = "on" | "off";
const SPELLINGS = ["Yes", "yes", "YES", " Yes", "Yes ", "No", "no", "NO", "nO", "true", "false", "0", "1", "ZZ Bank"];
const KEYS = ["bank", "has_nominee", "meeting_date", "agm_time", "nominee_fee", "issue_price", "new_shares"];
const words = fc.oneof(fc.constantFrom(...SPELLINGS), fc.string({ minLength: 1, maxLength: 8 }).filter((text) => text.trim() !== ""));
const rules = fc.tuple(fc.constantFrom(...KEYS), fc.constantFrom<SectionRule["op"]>("truthy", "equals", "notEquals"), words).map(([field, op, value]): SectionRule => (op === "truthy" ? { field, op } : { field, op, value }));
const uses = fc.constantFrom<Use>("on", "off");

// What the wizard decides for one section with the answer the page holds: the template as stored before its question was known to only decide
// sections, as stored by a save now, or with a type set on it.
function decide(rule: SectionRule, use: Use, answer: string | undefined, stored: "before" | "after" | FieldType) {
  const doc = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", use), rule }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ" }] }] }] };
  const saved = prepareTemplateWrite(doc).placeholders as Record<string, unknown>[];
  const placeholders = saved.map(({ yesNo, ...entry }) => ({ ...entry, ...(stored !== "before" && yesNo ? { yesNo } : {}), ...(stored === "before" || stored === "after" ? {} : { valueType: stored }) }));
  const specs = readFieldSpecs(placeholders, [rule.field]);
  const values = formatFieldValues(masterPayload([rule.field], answer === undefined ? {} : { [rule.field]: answer }), specs).values;
  return { type: specs[0]!.type, decision: decideSections(listSections(doc), { values })[0]! };
}

describe("a rule and the save of its template", () => {
  it("decides the same before and after, for every spelling of the rule and of the answer", () => {
    fc.assert(fc.property(rules, uses, words, (rule, use, answer) => {
      expect(decide(rule, use, answer, "after").decision).toEqual(decide(rule, use, answer, "before").decision);
    }), { numRuns: 500, examples: SPELLINGS.flatMap((value) => SPELLINGS.map((answer): [SectionRule, Use, string] => [{ field: "bank", op: "equals", value }, "off", answer])) });
  });

  it("an unanswered question leaves the section at its own default and stays open, whatever type it has", () => {
    fc.assert(fc.property(rules, uses, fc.constantFrom(undefined, "", " "), fc.constantFrom<"before" | "after" | FieldType>("before", "after", "boolean", "text"), (rule, use, blank, stored) => {
      expect(decide(rule, use, blank, stored).decision).toEqual({ id: "a", on: use === "on", by: "default", askField: rule.field });
    }), { numRuns: 500 });
  });

  it("the words a rule asks for can always be given: a list of Yes and No only when one of them is asked for", () => {
    fc.assert(fc.property(rules, (rule) => {
      const { type } = decide(rule, "off", undefined, "after");
      if (type !== "choice") return;
      expect(["Yes", "No"].some((answer) => decide(rule, "off", answer, "after").decision.on)).toBe(true);
      expect(rule.op === "truthy" || ["Yes", "No"].includes(rule.value)).toBe(true);
    }), { numRuns: 500, examples: SPELLINGS.map((value): [SectionRule] => [{ field: "bank", op: "equals", value }]) });
    expect(decide({ field: "bank", op: "equals", value: "yes" }, "off", undefined, "after").type).toBe("text");
    expect(decide({ field: "bank", op: "equals", value: "Yes" }, "off", undefined, "after").type).toBe("choice");
  });

  it("a date, time, amount or number keeps its own box", () => {
    const types = Object.fromEntries(KEYS.map((field) => [field, decide({ field, op: "truthy" }, "off", undefined, "after").type]));
    expect(types).toEqual({ bank: "choice", has_nominee: "choice", meeting_date: "date", agm_time: "time", nominee_fee: "currency", issue_price: "currency", new_shares: "number" });
  });
});
