import { describe, expect, it } from "vitest";
import { obligationBasisForExpressions } from "./obligation-basis-for-expressions";

const obligationEnd = { kind: "SOURCE", source: { kind: "OBLIGATION_PERIOD_END" } };
const formC = { kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month: 11, day: 30 };

describe("obligationBasisForExpressions", () => {
  it("uses FINANCIAL_PERIOD for obligation-period sources, including nested ones", () => {
    expect(obligationBasisForExpressions([obligationEnd])).toBe("FINANCIAL_PERIOD");
    expect(obligationBasisForExpressions([{ kind: "ADD_MONTHS", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 6 }])).toBe("FINANCIAL_PERIOD");
  });

  it("uses YEAR_OF_ASSESSMENT for fixed dates in the assessment year", () => {
    expect(obligationBasisForExpressions([formC])).toBe("YEAR_OF_ASSESSMENT");
  });

  it("prefers YEAR_OF_ASSESSMENT when a rule mixes both", () => {
    expect(obligationBasisForExpressions([obligationEnd, formC])).toBe("YEAR_OF_ASSESSMENT");
  });

  it("returns null for rolling rules with no period-based source", () => {
    expect(obligationBasisForExpressions([{ kind: "SOURCE", source: { kind: "CYCLE_END" } }])).toBeNull();
    expect(obligationBasisForExpressions([])).toBeNull();
  });
});
