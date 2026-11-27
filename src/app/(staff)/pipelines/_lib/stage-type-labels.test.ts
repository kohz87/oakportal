import { describe, expect, it } from "vitest";
import { STAGE_TYPE_OPTIONS, stageTypeLabel } from "./stage-type-labels";
import { stageTypeTone } from "./stage-type-tone";

describe("stageTypeLabel", () => {
  it("labels the stage types the builder offers", () => {
    expect(stageTypeLabel("ESIGNING")).toBe("E-signing");
    expect(stageTypeLabel("MANUAL")).toBe("Manual task");
    expect(stageTypeLabel("APPROVAL")).toBe("Approval");
  });

  it("falls back to the raw value", () => {
    expect(stageTypeLabel("SOMETHING_ELSE")).toBe("SOMETHING_ELSE");
  });

  it("offers all ten types in the mockup order and colours", () => {
    expect(STAGE_TYPE_OPTIONS.map((item) => item.label + ":" + item.tone)).toEqual([
      "Manual task:grey",
      "Company profile:blue",
      "Form request:blue",
      "Document request:blue",
      "Approval:violet",
      "Document generation:green",
      "E-signing:green",
      "Create service:green",
      "Wait until a date:grey",
      "Agent step (Score):amber",
    ]);
    expect(stageTypeTone("AGENT_STEP")).toBe("amber");
    expect(stageTypeTone("unknown")).toBe("grey");
  });
});
