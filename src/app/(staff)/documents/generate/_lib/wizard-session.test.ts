import { describe, expect, it } from "vitest";
import { readWizardSession } from "./wizard-session";
import { wizardSessionKey } from "./wizard-session-key";
import { wizardSessionValues } from "./wizard-session-values";

const templates = [{ id: "t1", name: "Board resolution", category: "RESOLUTION", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false }];
const companies = [{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K" }];
const state = { step: 3, templateIds: ["t1"], companyIds: ["c1"], category: "All", query: "", masterValues: { a: "b" } };

describe("readWizardSession", () => {
  it("brings back the choices and the draft they belong to", () => {
    const result = readWizardSession(JSON.stringify({ state, draftId: "d1" }), templates, companies);
    expect(result?.state.step).toBe(3);
    expect(result?.state.companyIds).toEqual(["c1"]);
    expect(result?.draftId).toBe("d1");
  });
  it("drops what no longer exists", () => {
    const result = readWizardSession(JSON.stringify({ state: { ...state, companyIds: ["gone"] }, draftId: null }), templates, companies);
    expect(result?.state.companyIds).toEqual([]);
    expect(result?.state.step).toBe(2);
  });
  it("keeps nothing for empty, broken, template-less or already started input", () => {
    expect(readWizardSession(null, templates, companies)).toBeNull();
    expect(readWizardSession("{not json", templates, companies)).toBeNull();
    expect(readWizardSession(JSON.stringify({ state: { step: 9 } }), templates, companies)).toBeNull();
    expect(readWizardSession(JSON.stringify({ state: { ...state, templateIds: ["gone"] } }), templates, companies)).toBeNull();
    expect(readWizardSession(JSON.stringify({ state, started: true }), templates, companies)).toBeNull();
  });
});

describe("wizardSessionKey", () => {
  it("is different for each person and workspace, so one cannot read another's batch", () => {
    const a = wizardSessionKey("userA:ws1");
    expect(wizardSessionKey("userB:ws1")).not.toBe(a);
    expect(wizardSessionKey("userA:ws2")).not.toBe(a);
    const store = new Map([[a, JSON.stringify({ state })]]);
    expect(readWizardSession(store.get(wizardSessionKey("userB:ws1")) ?? null, templates, companies)).toBeNull();
    expect(readWizardSession(store.get(a) ?? null, templates, companies)).not.toBeNull();
  });
});

describe("wizardSessionValues", () => {
  it("never keeps ID numbers, by question name or by what was typed", () => {
    const kept = wizardSessionValues({ "meeting.venue": "Boardroom", "signer.idNumber": "S1234567D", note: "Passport No: X1234567", other: "S1234567D" });
    expect(kept).toEqual({ "meeting.venue": "Boardroom" });
  });
});
