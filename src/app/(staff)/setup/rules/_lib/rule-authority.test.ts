import { describe, expect, it } from "vitest";
import { ruleAuthority } from "./rule-authority";

const presets = [{ code: "SG_ECI", name: "ECI", authority: "IRAS", plainRule: "", milestones: [] }];

describe("ruleAuthority", () => {
  it("reads the authority from the preset with the same code", () => {
    expect(ruleAuthority("SG_ECI", presets)).toBe("IRAS");
  });
  it("says not set for a rule without a preset", () => {
    expect(ruleAuthority("SG_CUSTOM", presets)).toBe("Not set");
  });
});
