import { describe, expect, it } from "vitest";
import { describeExpression } from "./describe-expression";

describe("describeExpression", () => {
  it("describes a month-end offset in words", () => {
    expect(describeExpression({ kind: "ADD_MONTHS_MONTH_END", source: { kind: "COMPANY_FIELD", field: "financialYearEnd" }, amount: 6 }))
      .toBe("Financial year end + 6 months (a month end stays a month end)");
  });
  it("describes a fixed date", () => {
    expect(describeExpression({ kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month: 11, day: 30 })).toBe("30 Nov in the year of assessment");
  });
  it("marks anything else as a custom rule", () => {
    expect(describeExpression({ kind: "COALESCE", candidates: [] })).toBe("Custom date rule (advanced)");
  });
  it("reads a preset's count from the obligation period end as Period end", () => {
    expect(describeExpression({ kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 7 })).toBe(
      "Period end + 7 months (a month end stays a month end)",
    );
  });
});
