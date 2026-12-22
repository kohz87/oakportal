import { describe, expect, it } from "vitest";
import { checkStepDrafts } from "./check-step-drafts";

describe("checkStepDrafts", () => {
  it("fills in the AI review settings with their defaults", () => {
    expect(checkStepDrafts("FORM_SUBMITTED", [{ actionType: "AI_REVIEW", config: {} }])).toEqual([
      { actionType: "AI_REVIEW", config: { customContext: "", includeAttachmentNames: true } },
    ]);
  });

  it("saves Hand to Score on every trigger, without a company chosen for one run", () => {
    for (const trigger of ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"] as const) {
      const [step] = checkStepDrafts(trigger, [{ actionType: "HAND_TO_SCORE", config: { what: "company", instruction: "ZZ UX TEST look", chosenCompanyId: "zz" } }]);
      expect(step?.config).toEqual({ what: "company", instruction: "ZZ UX TEST look" });
    }
  });

  it("refuses Hand to Score with nothing chosen", () => {
    expect(() => checkStepDrafts("COMPANY_CREATED", [{ actionType: "HAND_TO_SCORE", config: { what: "", instruction: "" } }])).toThrow("The Score step settings are not valid.");
  });

  it.each(["ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"] as const)("refuses AI review when the trigger is %s (DECISIONS 19)", (trigger) => {
    expect(() => checkStepDrafts(trigger, [{ actionType: "AI_REVIEW", config: {} }])).toThrow("AI review does not work with this trigger.");
  });

  it("refuses a second AI review step", () => {
    expect(() =>
      checkStepDrafts("FORM_SUBMITTED", [
        { actionType: "AI_REVIEW", config: {} },
        { actionType: "AI_REVIEW", config: {} },
      ]),
    ).toThrow("An automation can have one AI review step. Remove the extra one.");
  });

  it("refuses settings that are not valid for AI review", () => {
    expect(() => checkStepDrafts("FORM_SUBMITTED", [{ actionType: "AI_REVIEW", config: { surprise: true } }])).toThrow("The AI review settings are not valid.");
  });
});
