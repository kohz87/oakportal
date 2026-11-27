import { describe, expect, it } from "vitest";
import { buildStageInput, type StageFormValues } from "./build-stage-input";

const base: StageFormValues = {
  name: "KYC/CDD declarations",
  description: null,
  actionType: "ESIGNING",
  isRequired: true,
  limitDays: null,
  branchTargetId: undefined,
  checklist: " Passport copy \n\n Proof of address ",
  keptSettings: { signingOrder: "SEQUENTIAL" },
};

describe("buildStageInput", () => {
  it("trims checklist lines and keeps the saved settings", () => {
    const input = buildStageInput(base);
    expect(input.actionConfig.checklistItems).toEqual([{ label: "Passport copy" }, { label: "Proof of address" }]);
    expect(input.actionConfig.signingOrder).toBe("SEQUENTIAL");
    expect(input.actionConfig.branches).toEqual([]);
  });

  it("passes the time limit on, or none", () => {
    expect(buildStageInput({ ...base, limitDays: 5 }).limitDays).toBe(5);
    expect(buildStageInput(base).limitDays).toBeNull();
  });

  it("turns a branch target into a branch with the stage outcome", () => {
    const input = buildStageInput({ ...base, branchTargetId: "s9" });
    expect(input.actionConfig.branches).toEqual([{ outcomeType: "ESIGNING_ENVELOPE", goToStageId: "s9" }]);
  });

  it("rejects a branch on a manual stage", () => {
    expect(() => buildStageInput({ ...base, actionType: "MANUAL", branchTargetId: "s9" })).toThrow(
      "A manual stage cannot branch.",
    );
  });

  it("rejects an unknown stage type", () => {
    expect(() => buildStageInput({ ...base, actionType: "TELEPORT" })).toThrow("Choose a stage type.");
  });
});
