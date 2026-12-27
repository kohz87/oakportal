import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "../render-template-body";
import { listSections } from "../sections/list-sections";
import { newSectionAttrs } from "../sections/new-section-attrs";
import { SECTION_REPEATS, type SectionAttrs, type SectionRule } from "../sections/oak-node-schemas";
import type { TiptapNode } from "../tiptap-types";
import { OFFICER_POSTS } from "./officer-posts";
import { PERSON_FIELDS } from "./person-fields";
import { personRuleHolds } from "./person-rule-holds";
import { previewPeople } from "./preview-people";
import { repeatListTag } from "./repeat-list-tag";
import type { RepeatPerson } from "./to-repeat-rows";

const NOBODY = {
  name: "ZZ Kopi", uen: "ZZ1", entityType: null, status: null, incorporationDate: null, registeredAddress: null, homeCurrency: null, paidUpCapitalCents: null, issuedCapitalCents: null, financialYearEndDay: null, financialYearEndMonth: null, lastAgmDate: null,
  officers: [], shareholders: [],
};
const SOMEBODY = {
  ...NOBODY,
  officers: [{ id: "o1", name: "ZZ Tan", role: "DIRECTOR", identificationPrefix: "S", identificationLast4: "567D", nationality: "ZZ", address: "1 ZZ Road", appointmentDate: new Date("2026-01-02") }],
  shareholders: [{ id: "s1", name: "ZZ Ltd", isCorporate: true, uen: "ZZ2", address: "2 ZZ Road", shareClass: "Ordinary", shares: 5, percentage: 50 }],
};
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const people = SECTION_REPEATS.filter((one) => one !== "resolutions");
const section = fc.constantFrom(...people).chain((repeat) =>
  fc.record({
    repeat: fc.constant(repeat),
    posts: repeat === "officers" ? fc.option(fc.uniqueArray(fc.constantFrom(...OFFICER_POSTS), { minLength: 1, maxLength: 2 }), { nil: null }) : fc.constant(null),
    rule: fc.option(
      fc.tuple(fc.constantFrom(...PERSON_FIELDS[repeat].map(({ key }) => key), "item.kind"), fc.constantFrom("truthy", "equals", "notEquals"), fc.constantFrom("", "Yes", "Director", "ZZ")).map(([field, op, value]) => (op === "truthy" ? { field, op } : { field, op, value }) as SectionRule),
      { nil: null },
    ),
  }),
);
const print = (doc: TiptapNode, of: { company: typeof SOMEBODY | typeof NOBODY; contact: { name: string; email: null; phone: null } | null }) => renderTemplateBody(doc, previewPeople(listSections(doc).map(({ attrs }) => attrs), of), new Map(), "preview", {}, undefined, true);

describe("the preview of a template", () => {
  it("prints every section for each person at least once where the company has nobody, whomever the section is for", () => {
    fc.assert(
      fc.property(fc.array(section, { minLength: 1, maxLength: 6 }), (all) => {
        const doc: TiptapNode = { type: "doc", content: all.map((attrs, i) => ({ type: "oakSection", attrs: { ...newSectionAttrs("s" + i, "ZZ " + (i % 2), "required"), ...attrs } satisfies SectionAttrs, content: [line("Part" + i + " {{" + PERSON_FIELDS[attrs.repeat][0]!.key + "}}")] })) };
        const html = print(doc, { company: NOBODY, contact: null });
        all.forEach((_, i) => expect(html).toContain("Part" + i + " "));
      }),
      { numRuns: 300 },
    );
  });

  // Regression: somebody made up for "companies only" also stood among the real shareholders, with 50% more than there is.
  it("never puts somebody made up among the people of the company, and prints a section for them exactly when it is for one of them", () => {
    fc.assert(
      fc.property(fc.array(section.filter(({ repeat }) => repeat === "directors" || repeat === "shareholders" || repeat === "contacts"), { minLength: 1, maxLength: 6 }), (all) => {
        const doc: TiptapNode = { type: "doc", content: all.map((attrs, i) => ({ type: "oakSection", attrs: { ...newSectionAttrs("s" + i, "ZZ", "required"), ...attrs } satisfies SectionAttrs, content: [line("Part" + i + " {{" + PERSON_FIELDS[attrs.repeat][0]!.key + "}}")] })) };
        const people = previewPeople(listSections(doc).map(({ attrs }) => attrs), { company: SOMEBODY, contact: { name: "ZZ Lim", email: null, phone: null } });
        const html = print(doc, { company: SOMEBODY, contact: { name: "ZZ Lim", email: null, phone: null } });
        expect(html).not.toContain("Sample ");
        listSections(doc).forEach(({ attrs }, i) => expect(html.includes("Part" + i + " ")).toBe((people[repeatListTag(attrs)!] as RepeatPerson[]).some((row) => personRuleHolds(attrs, row))));
      }),
      { numRuns: 300 },
    );
  });

  it("says something in every field of somebody made up, and names them as a sample", () => {
    for (const repeat of people) {
      const doc: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "required"), repeat }, content: PERSON_FIELDS[repeat].filter(({ key }) => !key.endsWith(".isCorporate") && key !== "shareholder.role").map(({ key }) => line("[{{" + key + "}}]")) }] };
      const html = print(doc, { company: NOBODY, contact: null });
      expect(html).toContain("[Sample ");
      expect(html).not.toMatch(/\[\]|\[<span/);
    }
  });

  it("prints a repeat written in the text for a company with nobody in it", () => {
    const doc: TiptapNode = { type: "doc", content: [line("{{#each officers as officer}}"), line("{{officer.name}}, {{officer.idNumber}}"), line("{{/each}}"), line("{{#each shareholders as shareholder}}"), line("{{shareholder.name}}: {{shareholder.shares}}"), line("{{/each}}")] };
    const html = print(doc, { company: NOBODY, contact: null });
    expect(html).toContain("Sample officer 1, SAMPLE1");
    expect(html).toContain("Sample shareholder 1: 1,000");
  });
});
