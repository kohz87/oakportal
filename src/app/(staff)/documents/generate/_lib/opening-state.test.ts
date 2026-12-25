import { describe, expect, it } from "vitest";
import { openingState } from "./opening-state";
import type { WizardTemplate } from "./wizard-types";

const template = (id: string, more: Partial<WizardTemplate> = {}): WizardTemplate => ({ id, name: "ZZ " + id, category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false, ...more });
const TEMPLATES = [template("t1"), template("missing", { wordTemplate: true, wordFileMissing: true })];
const open = (with_: Parameters<typeof openingState>[0]) => {
  const { step, templateIds, companyIds, sendKey } = openingState(with_, TEMPLATES);
  return { step, templateIds, companyIds, named: sendKey !== undefined };
};

describe("openingState", () => {
  it("opens at the first step that needs something", () => {
    expect(open({})).toEqual({ step: 1, templateIds: [], companyIds: [], named: false });
    expect(open({ companyId: "c1" })).toEqual({ step: 1, templateIds: [], companyIds: ["c1"], named: false });
    expect(open({ templateId: "t1" })).toEqual({ step: 2, templateIds: ["t1"], companyIds: [], named: false });
    // The last step has the name of the batch from the start.
    expect(open({ templateId: "t1", companyId: "c1" })).toEqual({ step: 3, templateIds: ["t1"], companyIds: ["c1"], named: true });
  });

  it("takes the company of the top bar as picked, and still shows the step it can be changed at", () => {
    expect(open({ barCompanyId: "c9" })).toMatchObject({ step: 1, companyIds: ["c9"] });
    expect(open({ templateId: "t1", barCompanyId: "c9" })).toMatchObject({ step: 2, companyIds: ["c9"] });
    expect(open({ templateId: "t1", companyId: "c1", barCompanyId: "c9" })).toMatchObject({ step: 3, companyIds: ["c1"] });
  });

  it("does not take a template that is gone or cannot be used", () => {
    for (const templateId of ["nothing", "missing"]) expect(open({ templateId, companyId: "c1" })).toMatchObject({ step: 1, templateIds: [] });
  });
});
