import { describe, expect, it } from "vitest";
import { batchDraftKey } from "./batch-draft-key";
import { batchDraftPayload } from "./batch-draft-payload";
import { keepSettled } from "./keep-settled";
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

  it("keeps no answer the server filled in, which came back as a person's own; one a person gave stays", () => {
    const own = { "ZZ-CO-1": { "ZZ-TPL-1": { companyAnswers: { chair: { person: "officer:2" } } } } };
    const chair = { chair: { person: "officer:1" } };
    const settled = { companyAnswers: chair, people: { director: ["ZZ-P-1"] }, personAnswers: {}, own: own["ZZ-CO-1"] };
    // The batch never takes them in, so there is nothing to save.
    const read = keepSettled({ ...base, people: {}, own }, "ZZ-CO-1", settled);
    expect([read.companyAnswers, read.people, read.own]).toEqual([{}, {}, own]);
    // A draft from before holds them as well: opened, read and saved again it has only what the person gave.
    const old = keepSettled({ ...base, companyAnswers: { "ZZ-CO-1": chair }, own }, "ZZ-CO-1", settled);
    expect(old.companyAnswers).toEqual({ "ZZ-CO-1": chair });
    expect(batchDraftPayload(old)).toMatchObject({ companyAnswers: {}, people: {}, own });
    expect(batchDraftKey(old)).toBe(batchDraftKey(read));
  });

  it("keeps no list the server filled in, so whoever joins the company is in it when the draft is opened again; one whose answers were saved by name is kept", () => {
    expect(batchDraftPayload(base).people).toEqual({});
    expect(batchDraftPayload({ ...base, personAnswers: { "ZZ-CO-1": { director: { "ZZ UX TEST Ang": { shares: "1" } } } } }).people).toEqual(base.people);
  });

  it.each([
    ["step", { step: 3 }],
    ["templateIds", { templateIds: ["ZZ-TPL-2"] }],
    ["companyIds", { companyIds: [] }],
    ["masterValues", { masterValues: { clientName: "ZZ UX TEST Other" } }],
    ["own", { own: { "ZZ-CO-1": { "ZZ-TPL-1": { people: { director: ["ZZ-P-1"] } } } } }],
    ["personAnswers", { personAnswers: { "ZZ-CO-1": { answers: {} } } }],
    ["pickedContacts", { pickedContacts: { "ZZ-P-9": { key: "ZZ-P-9", name: "ZZ UX TEST Person", roles: [], sources: ["contacts"], corporate: false } } }],
  ] as [string, Partial<WizardState>][])("changes when %s changes", (_field, change) => {
    expect(batchDraftKey({ ...base, ...change })).not.toBe(batchDraftKey(base));
  });
});
