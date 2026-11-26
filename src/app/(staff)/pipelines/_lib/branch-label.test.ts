import { describe, expect, it } from "vitest";
import { branchLabel } from "./branch-label";

describe("branchLabel", () => {
  it("names the target stage of each branch", () => {
    const names = new Map([["s3", "E-signing"]]);
    expect(branchLabel([{ outcomeType: "ESIGNING_ENVELOPE", goToStageId: "s3" }], names)).toBe("Branch to E-signing");
  });

  it("returns null without branches and flags a missing target", () => {
    expect(branchLabel([], new Map())).toBeNull();
    expect(branchLabel([{ outcomeType: "COMPANY", goToStageId: "gone" }], new Map())).toBe(
      "Branch to a removed stage",
    );
  });
});
