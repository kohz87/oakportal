import { describe, expect, it } from "vitest";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { configureDetailsInput } from "./configure-details-input";
import { missingDetails } from "./missing-details";
import { personDetailsText } from "./person-details-text";
import type { DocumentPlan } from "./section-plan";
import type { WizardTemplate } from "./wizard-types";

const template = (id: string, version?: number, fieldSpecs: FieldSpec[] = []): WizardTemplate => ({ id, name: "ZZ " + id, category: "LETTER", placeholderKeys: [], fieldSpecs, wordTemplate: version === undefined, wordFileMissing: false, version });
const plan = (companyId: string, printed: string[], asked: string[] = [], of = template("t", 4)): DocumentPlan => ({ template: of, companyId, decisions: [], printed, asked });
const detail = (key: string, label: string): FieldSpec => ({ key, label, type: "text", choices: [], source: "inferred" });
const YEAR: FieldSpec = { key: "year_end", label: "Financial year end", type: "date", choices: [], source: "set" };
const PERSON = { key: "newDirector.name", label: "New director", type: "person", groups: [], peopleOnly: false, details: [detail("newDirector.idNumber", "New director ID number"), detail("newDirector.address", "New director address")] } satisfies CompanyQuestion;

const PERSON_SPECS: FieldSpec[] = [{ key: PERSON.key, label: PERSON.label, type: "person", choices: [], source: "set" }, ...PERSON.details];

describe("what Configure asks the server about the companies", () => {
  it("sends the record fields each document prints, with its own year, and only people picked from a list", () => {
    const picked = { a: { "newDirector.name": { person: "officer:1" }, bank: { text: "ZZ" } }, b: { "newDirector.name": { text: "ZZ Typed" } } };
    expect(configureDetailsInput({ plan: [plan("a", ["company.uen", "bank"], ["year_end"], template("t", 4, PERSON_SPECS)), plan("b", ["company.uen"])], specs: [YEAR], shared: { year_end: "2026-06-30" }, answers: picked })).toEqual({
      templateIds: ["t"], companyIds: ["a", "b"], templateVersions: { t: 4 }, companyAnswers: { a: { "newDirector.name": { person: "officer:1" } } },
      documents: [{ companyId: "a", templateId: "t", yearEnd: "2026-06-30", keys: ["company.uen"] }, { companyId: "b", templateId: "t", yearEnd: undefined, keys: ["company.uen"] }],
    });
  });

  it("asks nothing when nothing comes from a record, and leaves out a Word template that names no company field", () => {
    const ask = (one: DocumentPlan) => configureDetailsInput({ plan: [one], specs: [], shared: {}, answers: {} });
    expect(ask(plan("a", ["bank"]))).toBeNull();
    expect(ask(plan("a", ["company.uen"], [], template("w")))).toBeNull();
    // A Word template has no version, and the server reads its file for what it really prints.
    expect(ask(plan("a", [], [], { ...template("w"), recordKeys: ["company.uen"] }))).toEqual({ templateIds: ["w"], companyIds: ["a"], templateVersions: {}, companyAnswers: {}, documents: [{ companyId: "a", templateId: "w", yearEnd: undefined, keys: ["company.uen"] }] });
  });

  // Regression: a pick only a Word template asks for made the server refuse, and the check was lost for every company.
  it("sends a pick only when a template it names asks for that person", () => {
    const word = plan("a", PERSON_SPECS.map(({ key }) => key), [], template("w", undefined, PERSON_SPECS));
    const ask = (...plans: DocumentPlan[]) => configureDetailsInput({ plan: plans, specs: [], shared: {}, answers: { a: { "newDirector.name": { person: "officer:1" } } } });
    expect(ask(word)).toBeNull();
    expect(ask(word, plan("a", ["company.uen"]))).toMatchObject({ templateIds: ["t"], companyAnswers: {} });
    expect(ask(word, plan("a", [], [], template("t", 4, PERSON_SPECS)))).toMatchObject({ templateIds: ["t"], companyAnswers: { a: { "newDirector.name": { person: "officer:1" } } } });
  });
});

describe("what Configure says is missing", () => {
  const companies = [{ id: "a", name: "ZZ A", uen: "1" }, { id: "b", name: "ZZ B", uen: "2" }];
  const asks = (printed: string[]) => () => ({ questions: [PERSON], printed: new Set(printed) });

  it("names the blanks of the record and of the picked person by company, and only those a document prints", () => {
    const found = { a: { missing: ["company.registeredAddress"], people: { "newDirector.idNumber": "S••••567D", "newDirector.address": " " }, record: [] }, b: { missing: [], people: {}, record: [] } };
    const [only, ...more] = missingDetails(found, companies, asks(["newDirector.idNumber", "newDirector.address"]));
    expect(more).toEqual([]);
    expect(only!.company).toBe("ZZ A");
    expect(only!.labels).toEqual([expect.stringMatching(/address/i), "New director address"]);
    expect(missingDetails(found, companies, asks([]))[0]!.labels).toHaveLength(1);
    // A value given for these documents is no longer a blank.
    expect(missingDetails(found, companies, asks([]), { a: { "company.registeredAddress": { text: "2 ZZ Road" } } })).toEqual([]);
    expect(missingDetails({}, companies, asks([]))).toEqual([]);
  });

  it("shows a picked person's details in one line, and what they fill in until they are known", () => {
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D", "newDirector.address": "1 ZZ Road\nSingapore" })).toBe("ID number: S••••567D · Address: 1 ZZ Road, Singapore");
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D", "newDirector.address": "" })).toContain("Address: none on record");
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D" })).toBe("Also fills in: New director ID number, New director address.");
  });
});
