import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildOakDocValues } from "@/lib/templates/oak-doc/build-oak-doc-values";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { RECORD_CODE_CHOICES } from "@/lib/templates/sections/record-code-choices";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import { convertCondition } from "./convert-condition";

const CODED = [...RECORD_CODE_CHOICES.keys()];
const codeTexts = CODED.flatMap((field) => RECORD_CODE_CHOICES.get(field)!.flatMap((choice) => [choice.value, choice.label]));
const text = fc.oneof(fc.constantFrom("Yes", "No", "0", "false", "S$0.00", "Not applicable", " Yes", "yes", "undefined"), fc.constantFrom(...codeTexts), fc.string({ maxLength: 12, unit: "binary" }));
const condition: fc.Arbitrary<OakDocCondition> = fc.record({
  field: fc.constantFrom("custom.choice", "company.uen", "directors.isPlural", ...CODED),
  operator: fc.constantFrom("equals", "notEquals", "truthy"),
  value: fc.oneof(fc.constant(""), text),
});
// Answers are trimmed when they are stored, so a stored one is trimmed text or blank.
const stored = fc.record({ answer: fc.option(text.map((one) => one.trim())), entityType: fc.option(fc.constantFrom(...RECORD_CODE_CHOICES.get("company.entityType")!)), status: fc.option(fc.constantFrom(...RECORD_CODE_CHOICES.get("company.status")!)), many: fc.boolean() });

// Both decisions, each made from the values the way that engine gets them (load-oak-doc-fill.ts for Word, section-rule-values.ts here). Word tests
// stored codes, as in Oakcloud. Oakportal fills no status into a Word file yet, so its code stands for what Oakcloud tested.
function decide(one: OakDocCondition, { answer, entityType, status, many }: { answer: string | null; entityType: { value: string; label: string } | null; status: { value: string; label: string } | null; many: boolean }) {
  const data = { company: { uen: answer, entityType: entityType?.label ?? null, status: status?.label ?? null }, "directors.isPlural": many ? "Yes" : null, "custom.choice": answer };
  const values = buildOakDocValues({ data, master: { "custom.choice": answer ?? "" }, askedTags: ["custom.choice"], generatedBy: null, directorCount: many ? 2 : 1, shareholderCount: 1 });
  const word = evaluateCondition(one, { ...values, ...(entityType ? { "company.entityType": entityType.value } : {}), ...(status ? { "company.status": status.value } : {}) });
  const { use, rule, problem } = convertCondition(one);
  const sections = [{ attrs: { ...newSectionAttrs("s1", "ZZ", use), rule } }];
  return { word, oakportal: decideSections(sections, { values: sectionRuleValues(sections, data) })[0]!.on, problem };
}

describe("a converted condition", () => {
  it("decides as Word does for every stored value and blank", () => {
    fc.assert(
      fc.property(condition, stored, (one, value) => {
        const { word, oakportal, problem } = decide(one, value);
        // A rule that cannot be made is reported and its text always prints; every other one agrees.
        expect(oakportal).toBe(problem === "no-field" ? true : word);
      }),
      { numRuns: 5000 },
    );
  });

  it("makes a rule for every condition on a question, a record field and a coded field", () => {
    for (const field of ["custom.choice", "company.uen", "directors.isPlural", ...CODED]) expect(convertCondition({ field, operator: "truthy" }).problem).toBeNull();
  });

  it("agrees for every entity type and status, whichever way the condition spells it", () => {
    for (const field of CODED) {
      for (const spelled of RECORD_CODE_CHOICES.get(field)!.flatMap((choice) => [choice.value, choice.label])) {
        for (const operator of ["equals", "notEquals"] as const) {
          for (const choice of [null, ...RECORD_CODE_CHOICES.get(field)!]) {
            const { word, oakportal } = decide({ field, operator, value: spelled }, { answer: null, entityType: field === "company.entityType" ? choice : null, status: field === "company.status" ? choice : null, many: false });
            expect(oakportal, [field, operator, spelled, choice?.value].join(" ")).toBe(word);
          }
        }
      }
    }
  });
});
