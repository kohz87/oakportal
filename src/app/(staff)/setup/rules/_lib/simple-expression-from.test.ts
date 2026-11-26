import { describe, expect, it } from "vitest";
import { simpleExpressionFrom } from "./simple-expression-from";

describe("simpleExpressionFrom", () => {
  it("reads a day of the month", () => {
    expect(simpleExpressionFrom({ kind: "DAY_OF_MONTH", day: 15 })?.day).toBe("15");
  });
  it("returns null for a rule with extra keys so it stays as JSON", () => {
    expect(simpleExpressionFrom({ kind: "DAY_OF_MONTH", day: 15, extra: true })).toBeNull();
    expect(simpleExpressionFrom({ kind: "RELATIVE_TO_SOURCE", source: { kind: "CYCLE_START" }, offset: 1, unit: "CALENDAR_DAY" })).toBeNull();
  });
  it("returns null for a source the simple fields do not offer", () => {
    expect(simpleExpressionFrom({ kind: "ADD_CALENDAR_DAYS", source: { kind: "PARAMETER", key: "x" }, amount: 3 })).toBeNull();
  });
});
