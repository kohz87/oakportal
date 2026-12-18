import { describe, expect, it } from "vitest";
import { batchDraftKey } from "./batch-draft-key";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";

const base: WizardState = {
  ...INITIAL_WIZARD_STATE,
  step: 2,
  templateIds: ["ZZ-TPL-1"],
  companyIds: ["ZZ-CO-1"],
  masterValues: { clientName: "ZZ UX TEST Client" },
  people: { "ZZ-CO-1": { director: ["ZZ-P-1"] } },
  personAnswers: {},
  pickedContacts: {},
};

describe("batchDraftKey", () => {
  it("is the same when only the category or the search text differ", () => {
    expect(batchDraftKey({ ...base, category: "Filings" })).toBe(batchDraftKey(base));
    expect(batchDraftKey({ ...base, query: "ZZ" })).toBe(batchDraftKey(base));
  });

  it.each([
    ["step", { step: 3 }],
    ["templateIds", { templateIds: ["ZZ-TPL-2"] }],
    ["companyIds", { companyIds: [] }],
    ["masterValues", { masterValues: { clientName: "ZZ UX TEST Other" } }],
    ["people", { people: {} }],
    ["personAnswers", { personAnswers: { "ZZ-CO-1": { answers: {} } } }],
    ["pickedContacts", { pickedContacts: { "ZZ-P-9": { key: "ZZ-P-9", name: "ZZ UX TEST Person", roles: [], sources: ["contacts"], corporate: false } } }],
  ] as [string, Partial<WizardState>][])("changes when %s changes", (_field, change) => {
    expect(batchDraftKey({ ...base, ...change })).not.toBe(batchDraftKey(base));
  });
});
