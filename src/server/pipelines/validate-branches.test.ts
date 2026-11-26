import { describe, expect, it } from "vitest";
import { findBranchErrors, type BranchCheckStage } from "./validate-branches";

const company: BranchCheckStage = {
  id: "a",
  name: "Company profile",
  position: 1,
  actionType: "COMPANY_PROFILE",
  actionConfig: { branches: [{ outcomeType: "COMPANY", goToStageId: "c" }] },
};
const manual: BranchCheckStage = { id: "b", name: "Review", position: 2, actionType: "MANUAL", actionConfig: {} };
const sign: BranchCheckStage = { id: "c", name: "Sign", position: 3, actionType: "ESIGNING", actionConfig: {} };

describe("findBranchErrors", () => {
  it("accepts a branch to a later stage with the stage's own outcome", () => {
    expect(findBranchErrors([company, manual, sign])).toEqual([]);
  });

  it("rejects a branch to an earlier or the same stage", () => {
    const backwards = { ...company, actionConfig: { branches: [{ outcomeType: "COMPANY", goToStageId: "a" }] } };
    expect(findBranchErrors([backwards, manual, sign])).toHaveLength(1);
  });

  it("rejects a branch on a manual stage, and a branch with the wrong outcome", () => {
    const onManual = { ...manual, actionConfig: { branches: [{ outcomeType: "COMPANY", goToStageId: "c" }] } };
    expect(findBranchErrors([company, onManual, sign])).toEqual(["Review: a manual stage cannot branch."]);
    const wrong = { ...company, actionConfig: { branches: [{ outcomeType: "ESIGNING_ENVELOPE", goToStageId: "c" }] } };
    expect(findBranchErrors([wrong, manual, sign])[0]).toContain("must use the outcome COMPANY");
  });

  it("rejects a target that is not a stage of the version", () => {
    const missing = { ...company, actionConfig: { branches: [{ outcomeType: "COMPANY", goToStageId: "zz" }] } };
    expect(findBranchErrors([missing, manual, sign])).toEqual(["Company profile: the branch target is not a stage of this version."]);
  });
});
