import { describe, expect, it } from "vitest";
import { wizardStateFromDraft } from "./wizard-draft-state";

const templates = [{ id: "t1", name: "Board resolution", category: "RESOLUTION", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false }];
const companies = [{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K" }];
const saved = { step: 4, templateIds: ["t1", "gone"], companyIds: ["c1"], category: "All", query: "", masterValues: { a: "b" } };

describe("wizardStateFromDraft", () => {
  it("keeps the step and values and drops templates that no longer exist", () => {
    const state = wizardStateFromDraft(saved, templates, companies);
    expect(state.templateIds).toEqual(["t1"]);
    expect(state.step).toBe(3);
    expect(state.own).toEqual({ c1: { t1: { masterValues: { a: "b" } } } });
  });
  it("drops a Word template whose Word file is missing, and keeps one whose file is in place", () => {
    const withWord = [
      ...templates,
      { id: "w1", name: "Engagement letter", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: true, wordFileMissing: true },
      { id: "w2", name: "Consent letter", category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: true, wordFileMissing: false },
    ];
    expect(wizardStateFromDraft({ ...saved, templateIds: ["t1", "w1", "w2"] }, withWord, companies).templateIds).toEqual(["t1", "w2"]);
  });
  it("falls back to a step the person can use", () => {
    expect(wizardStateFromDraft({ ...saved, templateIds: ["gone"] }, templates, companies).step).toBe(1);
    expect(wizardStateFromDraft({ ...saved, companyIds: ["gone"] }, templates, companies).step).toBe(2);
  });
  it("turns saved text into what a date or amount control holds", () => {
    const typed = [{ ...templates[0]!, fieldSpecs: [{ key: "custom.agm_date", label: "AGM date", type: "date" as const, choices: [], source: "stored" as const }] }];
    const state = wizardStateFromDraft({ ...saved, masterValues: { "custom.agm_date": "15 Mar 2027" } }, typed, companies);
    expect(state.own.c1!.t1!.masterValues).toEqual({ "custom.agm_date": "2027-03-15" });
  });
});
