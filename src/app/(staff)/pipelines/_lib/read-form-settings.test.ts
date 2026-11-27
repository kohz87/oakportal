import { describe, expect, it } from "vitest";
import { buildStageInput } from "./build-stage-input";
import { readFormSettings } from "./read-form-settings";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("readFormSettings", () => {
  it("reads the settings of each type and skips empty fields", () => {
    expect(readFormSettings(form({ cfg_formId: "f1" }), "FORM_REQUEST")).toEqual({ formId: "f1" });
    expect(readFormSettings(form({ cfg_items: " Bank statement \n\nSales ledger", cfg_message: "" }), "DOCUMENT_REQUEST")).toEqual({ items: ["Bank statement", "Sales ledger"] });
    expect(readFormSettings(form({ cfg_approver: "role:r1" }), "APPROVAL")).toEqual({ approverRoleId: "r1" });
    expect(readFormSettings(form({ cfg_approver: "user:u1" }), "APPROVAL")).toEqual({ approverUserId: "u1" });
    expect(readFormSettings(form({ cfg_mode: "DUE_DATE", cfg_offsetDays: "-3", cfg_date: "" }), "WAIT_UNTIL")).toEqual({ mode: "DUE_DATE", offsetDays: -3 });
    expect(readFormSettings(form({ cfg_formId: "f1" }), "MANUAL")).toEqual({});
  });

  it("replaces the type's old settings when the stage is saved", () => {
    const input = buildStageInput({
      name: "Sign-off",
      description: null,
      actionType: "APPROVAL",
      isRequired: true,
      limitDays: null,
      branchTargetId: undefined,
      checklist: "",
      keptSettings: { approverUserId: "old" },
      settings: { approverRoleId: "r1" },
    });
    expect(input.actionConfig).toMatchObject({ approverRoleId: "r1" });
    expect(input.actionConfig.approverUserId).toBeUndefined();
  });
});
