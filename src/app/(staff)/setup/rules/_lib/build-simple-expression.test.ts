import { describe, expect, it } from "vitest";
import { buildSimpleExpression } from "./build-simple-expression";
import { DEFAULT_SIMPLE_EXPRESSION } from "./simple-expression-draft";
import { simpleExpressionFrom } from "./simple-expression-from";

describe("buildSimpleExpression", () => {
  it("builds a fixed date in the assessment year", () => {
    const expr = buildSimpleExpression({ ...DEFAULT_SIMPLE_EXPRESSION, kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", day: "30", month: "11" });
    expect(expr).toEqual({ kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month: 11, day: 30 });
  });
  it("builds months after the financial year end", () => {
    const expr = buildSimpleExpression({ ...DEFAULT_SIMPLE_EXPRESSION, kind: "ADD_MONTHS_MONTH_END", source: "financialYearEnd", amount: "6" });
    expect(expr).toEqual({ kind: "ADD_MONTHS_MONTH_END", source: { kind: "COMPANY_FIELD", field: "financialYearEnd" }, amount: 6 });
  });
  it("returns null for a day outside the month", () => {
    expect(buildSimpleExpression({ ...DEFAULT_SIMPLE_EXPRESSION, day: "40" })).toBeNull();
  });
  it("round-trips through simpleExpressionFrom", () => {
    const draft = { ...DEFAULT_SIMPLE_EXPRESSION, kind: "ADD_CALENDAR_DAYS" as const, source: "CYCLE_END" as const, amount: "-5" };
    const expr = buildSimpleExpression(draft);
    expect(simpleExpressionFrom(expr)).toEqual({ ...draft });
  });
});
