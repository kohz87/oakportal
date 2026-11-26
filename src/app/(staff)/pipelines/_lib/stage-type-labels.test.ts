import { describe, expect, it } from "vitest";
import { stageTypeLabel } from "./stage-type-labels";

describe("stageTypeLabel", () => {
  it("labels the stage types the builder offers", () => {
    expect(stageTypeLabel("ESIGNING")).toBe("E-signing");
    expect(stageTypeLabel("MANUAL")).toBe("Manual task");
  });

  it("falls back to the raw value", () => {
    expect(stageTypeLabel("APPROVAL")).toBe("APPROVAL");
  });
});
