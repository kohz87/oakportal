import { describe, expect, it } from "vitest";
import { buildOakDocItems } from "../oak-doc/build-oak-doc-items";
import type { OakDocPerson } from "../oak-doc/oak-doc-types";
import { personItem } from "../oak-doc/person-item";
import { renderTemplateBody } from "../render-template-body";
import { newSectionAttrs } from "../sections/new-section-attrs";
import type { SectionAttrs, SectionRepeat, SectionRule } from "../sections/oak-node-schemas";
import type { TiptapNode } from "../tiptap-types";
import { docPeople } from "./doc-people";
import { listSections } from "../sections/list-sections";
import { PERSON_FIELDS } from "./person-fields";
import { personRuleText } from "./person-rule-text";
import { previewPeople } from "./preview-people";
import { printedPersonFields } from "./printed-person-fields";
import { toRepeatRows } from "./to-repeat-rows";

const COMPANY = {
  name: "ZZ Kopi", uen: "ZZ1", entityType: null, status: null, incorporationDate: null, registeredAddress: null, homeCurrency: null, paidUpCapitalCents: null, issuedCapitalCents: null, financialYearEndDay: null, financialYearEndMonth: null, lastAgmDate: null,
  officers: [{ id: "o1", name: "ZZ Tan", role: "DIRECTOR", identificationPrefix: "S", identificationLast4: "567D", nationality: "ZZ", address: "1 ZZ Road", appointmentDate: new Date("2026-01-02") }],
  shareholders: [{ id: "s1", name: "ZZ Ltd", isCorporate: true, uen: "ZZ2", address: "2 ZZ Road", shareClass: "Ordinary", shares: 5, percentage: 50 }],
};
const PERSON: OakDocPerson = { name: "ZZ", role: "ZZ", rawRole: "ZZ", email: "zz@example.com", phone: "1", address: "a", identificationNumber: "••••1", idLabel: "ID", isCorporate: true, nationality: "ZZ", appointmentDate: new Date("2026-01-02") };
const para = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, repeat: SectionRepeat, content: TiptapNode[], attrs: Partial<SectionAttrs> = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, id, "on"), repeat, ...attrs }, content });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const decided = (body: TiptapNode) => listSections(body).map(({ attrs }) => ({ id: attrs.id, on: attrs.use !== "off" }));

describe("the fields about each person", () => {
  it("offered in the editor are exactly those the server fills in", () => {
    const items = buildOakDocItems(COMPANY);
    const keys = (list: SectionRepeat) => PERSON_FIELDS[list].map((field) => field.key).sort();
    // Whether a director is a company comes from the linked contact (load-picked-people.ts).
    expect(keys("directors")).toEqual([...Object.keys(items["repeat.directors"]![0]!.values), "director.isCorporate"].sort());
    expect(keys("shareholders")).toEqual(Object.keys(items["repeat.shareholders"]![0]!.values).sort());
    expect(keys("contacts")).toEqual(Object.keys(personItem("contact", PERSON).values).sort());
    expect(keys("signers")).toEqual(Object.keys(personItem("signer", PERSON).values).sort());
    expect(keys("authorisedRepresentatives")).toEqual(Object.keys(personItem("authorisedRepresentative", PERSON).values).sort());
  });

  it("that print are listed with their person, through the rule per person, so nobody else's number is read", () => {
    const rows = [
      { key: "a", idKey: "officer:a", values: { "director.isCorporate": "", "director.identificationNumber": "••••1" } },
      { key: "b", idKey: "officer:b", values: { "director.isCorporate": "Yes", "director.identificationNumber": "" } },
    ];
    const body = doc(
      section("id", "directors", [para("{{director.identificationNumber}} {{company.name}}")], { rule: { field: "director.isCorporate", op: "equals", value: "" } }),
      section("off", "directors", [para("{{director.identificationNumber}}")], { use: "off" }),
    );
    expect(printedPersonFields(body, decided(body), { "repeat.directors": rows }, new Map())).toEqual([{ key: "director.identificationNumber", person: rows[0] }]);
  });

  it("a second shareholding of one person keeps a key of its own", () => {
    const item = { key: "contact:1", values: {}, dates: {} };
    expect(toRepeatRows([item, item, { ...item, key: "contact:2" }]).map((row) => row.key)).toEqual(["contact:1", "contact:1#2", "contact:2"]);
  });
});

describe("what a template asks about people", () => {
  it("is one list per tag with the sections that use it, and the questions in their text and rules", () => {
    const body = doc(
      section("Transferor", "contacts", [para("{{contact.name}} {{item.shares}}")]),
      { ...section("t2", "contacts", [para("{{contact.name}}")], { rule: { field: "item.kind", op: "truthy" } }), attrs: { ...newSectionAttrs("t2", "transferor", "off"), repeat: "contacts", rule: { field: "item.kind", op: "truthy" } } },
      section("d", "directors", [para("{{director.name}}")]),
      section("r", "resolutions", [para("{{resolution.heading}}")]),
      // Chosen on the agreement, so nobody is asked for them.
      section("g", "signers", [para("{{signer.name}}")]),
      section("a", "authorisedRepresentatives", [para("{{authorisedRepresentative.name}}")]),
    );
    const placeholders = [{ fieldKind: "personField", key: "item.shares", repeaterTag: "repeat.contacts.transferor", label: "Shares sold", type: "number", required: true }];
    const people = docPeople(listSections(body), new Map(), placeholders);
    expect(people.pickTags).toEqual(["repeat.contacts.transferor", "repeat.directors"]);
    expect(people.sectionsOf).toEqual({ "repeat.contacts.transferor": ["Transferor", "t2"], "repeat.directors": ["d"] });
    expect(people.labels).toEqual({ "repeat.contacts.transferor": "Transferor" });
    expect(people.fields["repeat.contacts.transferor"]).toMatchObject([{ key: "shares", label: "Shares sold", type: "number", required: true }, { key: "kind", label: "Kind", type: "text" }]);
  });
});

describe("the preview of a template", () => {
  it("prints every kind of repeated section, from the sample company", () => {
    const body = doc(
      section("d", "directors", [para("D {{director.name}}")]),
      section("s", "shareholders", [para("S {{shareholder.name}}")]),
      section("c", "contacts", [para("C {{contact.name}}")]),
      section("r", "resolutions", [para("R {{resolution.heading}}")]),
      section("g", "signers", [para("G {{signer.name}}")]),
      section("a", "authorisedRepresentatives", [para("A {{authorisedRepresentative.name}}")]),
    );
    const html = renderTemplateBody(body, previewPeople(listSections(body).map(({ attrs }) => attrs), { company: COMPANY, contact: { name: "ZZ Lim", email: null, phone: null } }), new Map(), "preview");
    for (const text of ["D ZZ Tan", "S ZZ Ltd", "C ZZ Lim", "R {{resolution.heading}}"]) expect(html).toContain(text);
    expect(html).not.toMatch(/\{\{(signer|authorisedRepresentative)/);
  });
});

describe("a rule per person in words", () => {
  it("says who a section is for", () => {
    const of = (op: SectionRule["op"], value = "", field = "director.isCorporate") => personRuleText(op === "truthy" ? { field, op } : { field, op, value });
    expect([of("truthy"), of("equals", "Yes"), of("notEquals", "")]).toEqual(Array(3).fill("companies only"));
    expect([of("equals", ""), of("notEquals", "Yes")]).toEqual(Array(2).fill("people only"));
    expect(of("notEquals", "ZZ")).toBe("only when Is a company is not ZZ");
    expect(of("equals", "Secretary", "director.role")).toBe("only when Role is Secretary");
    expect(of("equals", "", "item.shares")).toBe("only when Shares is blank");
  });
});
