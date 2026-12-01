import { describe, expect, it } from "vitest";
import { wizardStateFromDraft } from "./wizard-draft-state";

const templates = [{ id: "t1", name: "Board resolution", category: "RESOLUTION", placeholderKeys: [], wordTemplate: false }];
const companies = [{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K" }];
const saved = { step: 4, templateIds: ["t1", "gone"], companyIds: ["c1"], category: "All", query: "", masterValues: { a: "b" } };

describe("wizardStateFromDraft", () => {
  it("keeps the step and values and drops templates that no longer exist", () => {
    const state = wizardStateFromDraft(saved, templates, companies);
    expect(state.templateIds).toEqual(["t1"]);
    expect(state.step).toBe(4);
    expect(state.masterValues).toEqual({ a: "b" });
  });
  it("drops an Oakcloud Word template that was in a saved draft", () => {
    const withWord = [...templates, { id: "w1", name: "Engagement letter", category: "LETTER", placeholderKeys: [], wordTemplate: true }];
    expect(wizardStateFromDraft({ ...saved, templateIds: ["t1", "w1"] }, withWord, companies).templateIds).toEqual(["t1"]);
  });
  it("falls back to a step the person can use", () => {
    expect(wizardStateFromDraft({ ...saved, templateIds: ["gone"] }, templates, companies).step).toBe(1);
    expect(wizardStateFromDraft({ ...saved, companyIds: ["gone"] }, templates, companies).step).toBe(2);
  });
});
