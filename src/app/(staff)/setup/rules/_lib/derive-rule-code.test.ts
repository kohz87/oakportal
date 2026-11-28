import { describe, expect, it } from "vitest";
import { deriveRuleCode } from "./derive-rule-code";

describe("deriveRuleCode", () => {
  it("makes an upper-case code from the rule name", () => {
    expect(deriveRuleCode("Annual return (Harbourline)")).toBe("SG_ANNUAL_RETURN_HARBOURLINE");
    expect(deriveRuleCode("  ")).toBe("");
  });
});
