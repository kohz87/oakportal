import { describe, expect, it } from "vitest";
import { ruleIdFromResult } from "./rule-id-from-result";

describe("ruleIdFromResult", () => {
  it("reads the id from a rule view", () => {
    expect(ruleIdFromResult({ rule: { id: "r1" }, draft: null })).toBe("r1");
  });
  it("returns null for a proposal row", () => {
    expect(ruleIdFromResult({ id: "p1", status: "PENDING" })).toBeNull();
  });
});
