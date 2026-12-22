import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { sectionedDocs, wildText } from "../../../../tests/helpers/live-doc-arbitraries";
import { applySections } from "./apply-sections";
import { decideSections, type SectionTicks } from "./decide-sections";
import { listSections } from "./list-sections";
import { newSectionAttrs } from "./new-section-attrs";
import { SECTION_USES, type SectionRule } from "./oak-node-schemas";
import { sectionRuleValues } from "./section-rule-values";

// Every rule with every kind of answer, and what the rule says to it. null: there is no answer, so the rule says nothing.
const RULES: [SectionRule | null, string | undefined, boolean | null][] = [
  [null, undefined, null],
  [null, "Yes", null],
  [{ field: "nominee", op: "truthy" }, undefined, null],
  [{ field: "nominee", op: "truthy" }, "  ", null],
  [{ field: "nominee", op: "truthy" }, "Yes", true],
  [{ field: "nominee", op: "truthy" }, "No", false],
  [{ field: "nominee", op: "truthy" }, "S$0.00", false],
  [{ field: "nominee", op: "equals", value: "Yes" }, undefined, null],
  [{ field: "nominee", op: "equals", value: "Yes" }, "", null],
  [{ field: "nominee", op: "equals", value: "Yes" }, "Yes", true],
  [{ field: "nominee", op: "equals", value: "Yes" }, "No", false],
  [{ field: "nominee", op: "notEquals", value: "Yes" }, undefined, null],
  [{ field: "nominee", op: "notEquals", value: "Yes" }, "Yes", false],
  [{ field: "nominee", op: "notEquals", value: "Yes" }, "No", true],
];
const TICKS = [undefined, true, false];
const ticks = (value: boolean | undefined): SectionTicks => (value === undefined ? {} : { s1: value });

describe("which sections a document has", () => {
  it("the first that applies wins, for every combination of use, ticks, rule and answer", () => {
    for (const use of SECTION_USES) for (const person of TICKS) for (const batch of TICKS) for (const [rule, answer, says] of RULES) {
      const section = { attrs: { ...newSectionAttrs("s1", "ZZ", use), rule } };
      const [got] = decideSections([section], { person: ticks(person), batch: ticks(batch), values: answer === undefined ? {} : { nominee: answer } });
      const askField = rule && says === null ? "nominee" : null;
      const want =
        use === "required" ? { id: "s1", on: true, by: "required" }
        : person !== undefined ? { id: "s1", on: person, by: "person", askField }
        : batch !== undefined ? { id: "s1", on: batch, by: "batch", askField }
        : says !== null ? { id: "s1", on: says, by: "rule", askField }
        : { id: "s1", on: use === "on", by: "default", askField };
      expect(got, JSON.stringify({ use, person, batch, rule, answer })).toEqual(want);
    }
  });

  it("decides each section once, in order, whatever the document, the ticks and the answers", () => {
    const tickSets = fc.dictionary(fc.oneof(fc.constantFrom("constructor", "toString"), fc.string({ maxLength: 5 })), fc.boolean());
    fc.assert(fc.property(sectionedDocs, tickSets, tickSets, fc.dictionary(fc.string(), wildText), (doc, person, batch, data) => {
      const sections = listSections(doc);
      const decisions = decideSections(sections, { person, batch, values: sectionRuleValues(sections, data) });
      expect(decisions.map((one) => one.id)).toEqual(sections.map((one) => one.attrs.id));
      const kept = listSections(applySections(doc, decisions));
      expect(kept).toEqual(sections.filter((_, i) => decisions[i]!.on));
      for (const section of sections) if (section.attrs.use === "required") expect(kept).toContain(section);
      if (sections.length === 0) expect(applySections(doc, decisions)).toBe(doc);
    }), { numRuns: 300 });
  });

  it("reads a rule's field the way a {{field}} prints, and never from an object's own names", () => {
    const of = (field: string) => [{ attrs: { ...newSectionAttrs("s1", "ZZ", "on"), rule: { field, op: "truthy" as const } } }];
    expect(sectionRuleValues(of("company.name"), { company: { name: "ZZ Co" } })).toEqual({ "company.name": "ZZ Co" });
    expect(sectionRuleValues(of("nominee"), { nominee: true })).toEqual({ nominee: "Yes" });
    expect(sectionRuleValues(of("nominee"), { nominee: " " })).toEqual({});
    expect(sectionRuleValues(of("constructor"), {})).toEqual({});
  });
});
