import { describe, expect, it } from "vitest";
import { describeRuleDefaults } from "./describe-rule-defaults";

describe("describeRuleDefaults", () => {
  it("lists the defaults", () => {
    expect(describeRuleDefaults({ "due-day": 30, reminder: true }, true)).toBe("On by default · due-day: 30, reminder: true");
  });
  it("says when there are none", () => {
    expect(describeRuleDefaults({}, false)).toBe("Off by default · no parameter defaults");
  });
});
