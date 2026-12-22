import { describe, expect, it } from "vitest";
import { applyTriggerPatch } from "./apply-trigger-patch";
import type { AutomationDraft } from "./draft-state";

const SAVED: AutomationDraft = {
  name: "ZZ UX TEST",
  description: "",
  trigger: "FORM_SUBMITTED",
  formId: "f1",
  conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "not_empty" }] }] },
  steps: [],
};

describe("applyTriggerPatch", () => {
  it("clears the old form's conditions when another form is chosen, and brings them back with the saved form", () => {
    const moved = applyTriggerPatch(SAVED, SAVED, { formId: "f2" });
    expect([moved.formId, moved.conditions]).toEqual(["f2", {}]);
    expect(applyTriggerPatch(moved, SAVED, { formId: "f1" }).conditions).toEqual(SAVED.conditions);
  });

  it("never carries one trigger's conditions to another", () => {
    const company = applyTriggerPatch(SAVED, SAVED, { trigger: "COMPANY_CREATED" });
    expect([company.formId, company.conditions]).toEqual([null, {}]);
    const savedCompany: AutomationDraft = { ...SAVED, trigger: "COMPANY_CREATED", formId: null, conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "company.status", operator: "equals", value: "LIVE" }] }] } };
    const toForm = applyTriggerPatch(savedCompany, savedCompany, { trigger: "FORM_SUBMITTED" });
    expect([toForm.formId, toForm.conditions]).toEqual([null, {}]);
    expect(applyTriggerPatch(toForm, savedCompany, { trigger: "COMPANY_CREATED" }).conditions).toEqual(savedCompany.conditions);
  });

  it("keeps the conditions when the form does not change", () => {
    expect(applyTriggerPatch(SAVED, SAVED, { trigger: "FORM_SUBMITTED" }).conditions).toEqual(SAVED.conditions);
  });
});
