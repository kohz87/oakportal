import { describe, expect, it } from "vitest";
import { parseAutomationConditions } from "./parse-automation-conditions";
import { evaluateAutomationConditions } from "./run/evaluate-automation-conditions";

// The builder saves conditions in the shape the runner reads. The round trip: saved, read back, checked on a response's facts.
describe("automation conditions round trip", () => {
  const saved = parseAutomationConditions({
    groups: [{ logic: "and", rules: [{ fieldKey: "answer.entity_type", operator: "equals", value: "Sole proprietor" }] }],
  });

  it("is met by a response with the same answer", () => {
    expect(evaluateAutomationConditions(saved, { "answer.entity_type": "Sole proprietor" }).met).toBe(true);
  });

  it("is not met by another answer, with a plain reason", () => {
    const outcome = evaluateAutomationConditions(saved, { "answer.entity_type": "Company" }, { "answer.entity_type": "Entity type" });
    expect(outcome.met).toBe(false);
    expect(outcome.reason).toBe("Conditions not met: Entity type did not match.");
  });

  it("fails closed for a stored value the runner cannot read", () => {
    expect(evaluateAutomationConditions({ groups: "x" }, {}).met).toBe(false);
  });

  it("accepts an empty condition as always met", () => {
    expect(parseAutomationConditions({})).toEqual({});
    expect(evaluateAutomationConditions({}, {}).met).toBe(true);
  });

  it("refuses a question that is not an answer key, and a value-less equals", () => {
    expect(() => parseAutomationConditions({ groups: [{ logic: "and", rules: [{ fieldKey: "entity", operator: "equals", value: "x" }] }] })).toThrow();
    expect(() => parseAutomationConditions({ groups: [{ logic: "and", rules: [{ fieldKey: "answer.a", operator: "equals", value: "" }] }] })).toThrow(
      "Each condition needs an answer to check against.",
    );
  });

  it("refuses a visibility operator, which the runner does not check", () => {
    expect(() => parseAutomationConditions({ groups: [{ logic: "and", rules: [{ fieldKey: "answer.a", operator: "is_visible" }] }] })).toThrow();
  });
});
