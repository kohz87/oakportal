import { describe, expect, it } from "vitest";
import { stageLabel } from "./stage-label";

describe("stageLabel", () => {
  it("names each stage", () => {
    expect(stageLabel("PROSPECT")).toBe("Prospect");
    expect(stageLabel("ONBOARDING")).toBe("Onboarding");
    expect(stageLabel("ACTIVE")).toBe("Active");
    expect(stageLabel("DORMANT")).toBe("Dormant");
    expect(stageLabel("CEASED")).toBe("Ceased");
  });
});
