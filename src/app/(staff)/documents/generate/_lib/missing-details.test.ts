import { describe, expect, it } from "vitest";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { configureDetailsInput } from "./configure-details-input";
import { missingDetails } from "./missing-details";
import { personDetailsText } from "./person-details-text";
import type { DocumentPlan } from "./section-plan";
import type { WizardTemplate } from "./wizard-types";

const template = (id: string, version?: number): WizardTemplate => ({ id, name: "ZZ " + id, category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: version === undefined, wordFileMissing: false, version });
const plan = (companyId: string, printed: string[], asked: string[] = [], of = template("t", 4)): DocumentPlan => ({ template: of, companyId, decisions: [], printed, asked });
const detail = (key: string, label: string): FieldSpec => ({ key, label, type: "text", choices: [], source: "inferred" });
const YEAR: FieldSpec = { key: "year_end", label: "Financial year end", type: "date", choices: [], source: "set" };
const PERSON = { key: "newDirector.name", label: "New director", type: "person", groups: [], peopleOnly: false, details: [detail("newDirector.idNumber", "New director ID number"), detail("newDirector.address", "New director address")] } satisfies CompanyQuestion;

describe("what Configure asks the server about the companies", () => {
  it("sends the record fields each document prints, with its own year, and only people picked from a list", () => {
    const picked = { a: { "newDirector.name": { person: "officer:1" }, bank: { text: "ZZ" } }, b: { "newDirector.name": { text: "ZZ Typed" } } };
    expect(configureDetailsInput({ plan: [plan("a", ["company.uen", "bank"], ["year_end"]), plan("b", ["company.uen"])], specs: [YEAR], questions: [PERSON], shared: { year_end: "2026-06-30" }, answers: picked })).toEqual({
      templateIds: ["t"], companyIds: ["a", "b"], templateVersions: { t: 4 }, companyAnswers: { a: { "newDirector.name": { person: "officer:1" } } },
      documents: [{ companyId: "a", yearEnd: "2026-06-30", keys: ["company.uen"] }, { companyId: "b", yearEnd: undefined, keys: ["company.uen"] }],
    });
  });

  it("asks nothing when nothing comes from a record, and leaves a Word template out", () => {
    const ask = (one: DocumentPlan) => configureDetailsInput({ plan: [one], specs: [], questions: [PERSON], shared: {}, answers: {} });
    expect(ask(plan("a", ["bank"]))).toBeNull();
    expect(ask(plan("a", ["company.uen"], [], template("w")))).toBeNull();
  });
});

describe("what Configure says is missing", () => {
  const companies = [{ id: "a", name: "ZZ A", uen: "1" }, { id: "b", name: "ZZ B", uen: "2" }];
  const asks = (printed: string[]) => () => ({ questions: [PERSON], printed: new Set(printed) });

  it("names the blanks of the record and of the picked person by company, and only those a document prints", () => {
    const found = { a: { missing: ["company.registeredAddress"], people: { "newDirector.idNumber": "S••••567D", "newDirector.address": " " } }, b: { missing: [], people: {} } };
    const [only, ...more] = missingDetails(found, companies, asks(["newDirector.idNumber", "newDirector.address"]));
    expect(more).toEqual([]);
    expect(only!.company).toBe("ZZ A");
    expect(only!.labels).toEqual([expect.stringMatching(/address/i), "New director address"]);
    expect(missingDetails(found, companies, asks([]))[0]!.labels).toHaveLength(1);
    expect(missingDetails({}, companies, asks([]))).toEqual([]);
  });

  it("shows a picked person's details in one line, and what they fill in until they are known", () => {
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D", "newDirector.address": "1 ZZ Road\nSingapore" })).toBe("ID number: S••••567D · Address: 1 ZZ Road, Singapore");
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D", "newDirector.address": "" })).toContain("Address: none on record");
    expect(personDetailsText(PERSON, { "newDirector.idNumber": "S••••567D" })).toBe("Also fills in: New director ID number, New director address.");
  });
});
