import { describe, expect, it } from "vitest";
import { stageMoveForm } from "./stage-move-form";

describe("stageMoveForm", () => {
  it("carries the company, the new stage and the stage the person expects it to be in", () => {
    const form = stageMoveForm("c1", "DORMANT", "ACTIVE");
    expect(form.get("companyId")).toBe("c1");
    expect(form.get("stage")).toBe("DORMANT");
    expect(form.get("expectedStage")).toBe("ACTIVE");
  });

  it("makes an Undo expect the stage the change set, not the old one", () => {
    // Moved ACTIVE to DORMANT; Undo moves back to ACTIVE and expects DORMANT.
    const undo = stageMoveForm("c1", "ACTIVE", "DORMANT");
    expect(undo.get("stage")).toBe("ACTIVE");
    expect(undo.get("expectedStage")).toBe("DORMANT");
  });
});
