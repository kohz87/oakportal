import { describe, expect, it } from "vitest";
import type { CompanySnapshot } from "@/lib/templates/build-template-data-types";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { lookupPath } from "@/lib/templates/lookup-path";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import { decideSections } from "./decide-sections";
import { newSectionAttrs } from "./new-section-attrs";
import type { SectionRule } from "./oak-node-schemas";
import { RECORD_CODE_CHOICES } from "./record-code-choices";
import { sectionRuleText } from "./section-rule-text";
import { sectionRuleValues } from "./section-rule-values";

const COMPANY: CompanySnapshot = {
  name: "ZZ UX TEST", uen: "ZZ", entityType: null, status: null, incorporationDate: null, registeredAddress: null, homeCurrency: null, paidUpCapitalCents: null, issuedCapitalCents: null,
  financialYearEndDay: null, financialYearEndMonth: null, lastAgmDate: null, officers: [], shareholders: [],
  details: { gstNumber: null, gstRegistrationDate: null, primaryActivity: null, secondaryActivity: null, auditorName: null, auditorAddress: null, shareClasses: [], directorsFees: [], latestYearEnd: null },
};
const dataOf = (company: Partial<CompanySnapshot>) => buildSnapshotData({ company: { ...COMPANY, ...company }, contact: null, firmName: "ZZ", today: new Date("2026-12-01T00:00:00Z") });
const decide = (rule: SectionRule, data: Record<string, unknown>) => {
  const sections = [{ attrs: { ...newSectionAttrs("s1", "ZZ", "on"), rule } }];
  return decideSections(sections, { values: sectionRuleValues(sections, data) })[0]!;
};

// Every field stored as a code, with every code the record can hold against every code a rule can name: exhaustive.
describe("rules on record fields stored as a code", () => {
  for (const [field, choices] of RECORD_CODE_CHOICES) {
    const name = field.replace("company.", "") as "entityType" | "status";

    it(field + ": a rule compares the stored code, written as the code or as it prints", () => {
      for (const stored of choices) {
        const data = dataOf({ [name]: stored.value });
        expect(lookupPath({ data, aliases: {} }, field)).toBe(stored.label);
        for (const named of choices) for (const value of [named.value, named.label]) {
          const same = named.value === stored.value;
          expect(decide({ field, op: "equals", value }, data), stored.value + " is " + value).toMatchObject({ on: same, by: "rule" });
          expect(decide({ field, op: "notEquals", value }, data), stored.value + " is not " + value).toMatchObject({ on: !same, by: "rule" });
        }
        expect(decide({ field, op: "equals", value: "ZZ nothing" }, data)).toMatchObject({ on: false, by: "rule" });
        expect(decide({ field, op: "equals", value: stored.value }, dataOf({}))).toMatchObject({ on: true, by: "default", askField: field });
      }
    });

    it(field + ": no code or words stand for two values, and the screen shows words", () => {
      const texts = choices.flatMap((choice) => [...new Set([choice.value, choice.label])]);
      expect(new Set(texts).size).toBe(texts.length);
      for (const { value, label } of choices) for (const written of [value, label]) expect(sectionRuleText({ field, op: "equals", value: written }, () => "ZZ")).toBe("ZZ is " + label);
    });
  }

  it("the list names every such field: any other text of the company prints as it is stored", () => {
    const code = "ZZ_SOME_CODE";
    const texts = Object.fromEntries(Object.entries({ ...COMPANY, details: undefined }).filter(([, value]) => value === null).map(([key]) => [key, /Cents|Day|Month|Date/.test(key) ? null : code]));
    const details = Object.fromEntries(Object.entries(COMPANY.details!).map(([key, value]) => [key, value === null && !/Date|YearEnd/.test(key) ? code : value])) as CompanySnapshot["details"];
    const data = dataOf({ ...texts, details });
    const reworded = PLACEHOLDER_CATALOGUE.filter(({ key }) => key.startsWith("company.") && /some.code/i.test(String(lookupPath({ data, aliases: {} }, key))) && lookupPath({ data, aliases: {} }, key) !== code);
    expect(reworded.map((entry) => entry.key).sort()).toEqual([...RECORD_CODE_CHOICES.keys()].sort());
  });
});
