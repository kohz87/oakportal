import { describe, expect, it } from "vitest";
import { planFinancialPeriods } from "./plan-financial-periods";

describe("planFinancialPeriods", () => {
  it("derives provisional annual periods and the normal YA mapping", () => {
    const plan = planFinancialPeriods(
      { financialYearEndMonth: 3, financialYearEndDay: 31, incorporationDate: "2015-01-05" },
      "2025-01-01",
      "2027-12-31",
    );
    expect(plan.periods.map((period) => [period.start, period.end, period.yearsOfAssessment])).toEqual([
      ["2024-04-01", "2025-03-31", [2026]],
      ["2025-04-01", "2026-03-31", [2027]],
      ["2026-04-01", "2027-03-31", [2028]],
    ]);
    expect(plan.periods.every((period) => period.reviewReasons.length === 0)).toBe(true);
  });

  it("does not fabricate a prior YA for a company incorporated in 2026", () => {
    const plan = planFinancialPeriods(
      { financialYearEndMonth: 3, financialYearEndDay: 31, incorporationDate: "2026-02-10" },
      "2025-01-01",
      "2027-12-31",
    );
    expect(plan.periods[0]).toMatchObject({
      start: "2026-02-10",
      end: "2026-03-31",
      yearsOfAssessment: [2027],
      reviewReasons: ["FIRST_FINANCIAL_PERIOD_UNCONFIRMED", "YEAR_OF_ASSESSMENT_UNCONFIRMED"],
    });
  });

  it("lets confirmed periods win and flags the gap after an FYE change", () => {
    const plan = planFinancialPeriods(
      {
        financialYearEndMonth: 3,
        financialYearEndDay: 31,
        confirmedPeriods: [{ start: "2025-01-01", end: "2025-12-31", source: "CONFIRMED" }],
      },
      "2025-06-01",
      "2026-12-31",
    );
    expect(plan.periods.map((period) => [period.start, period.end, period.source, period.reviewReasons])).toEqual([
      ["2025-01-01", "2025-12-31", "CONFIRMED", []],
      ["2026-01-01", "2026-03-31", "DERIVED", ["FINANCIAL_PERIOD_GAP_AFTER_FYE_CHANGE", "YEAR_OF_ASSESSMENT_UNCONFIRMED"]],
    ]);
  });

  it("keeps an explicit multi-YA allocation on a confirmed period", () => {
    const plan = planFinancialPeriods(
      { confirmedPeriods: [{ start: "2024-06-01", end: "2025-12-31", source: "CONFIRMED", yearsOfAssessment: [2025, 2026] }] },
      "2025-01-01",
      "2026-12-31",
    );
    expect(plan.periods).toHaveLength(1);
    expect(plan.periods[0]).toMatchObject({ yearsOfAssessment: [2025, 2026], reviewReasons: ["MULTIPLE_YEARS_OF_ASSESSMENT"] });
  });

  it("reports a missing FYE instead of guessing", () => {
    expect(planFinancialPeriods({}, "2025-01-01", "2026-01-01")).toEqual({ periods: [], missingFinancialYearEnd: true });
  });

  it("keeps a 29 February FYE a month end in every year", () => {
    const plan = planFinancialPeriods({ financialYearEndMonth: 2, financialYearEndDay: 29 }, "2027-01-01", "2028-12-31");
    expect(plan.periods.map((period) => period.end)).toEqual(["2027-02-28", "2028-02-29"]);
  });

  it("plans the Singapore FYE 31 May periods around a 1 Jan 2025 start", () => {
    const plan = planFinancialPeriods({ financialYearEndMonth: 5, financialYearEndDay: 31 }, "2023-01-01", "2026-12-31");
    expect(plan.periods.map((period) => [period.start, period.end, period.yearsOfAssessment])).toEqual([
      ["2022-06-01", "2023-05-31", [2024]],
      ["2023-06-01", "2024-05-31", [2025]],
      ["2024-06-01", "2025-05-31", [2026]],
      ["2025-06-01", "2026-05-31", [2027]],
    ]);
  });

  it("keeps the year still in progress for a 30 June FYE with a 1 July start", () => {
    const plan = planFinancialPeriods({ financialYearEndMonth: 6, financialYearEndDay: 30 }, "2026-01-01", "2028-06-30");
    expect(plan.periods.map((period) => period.end)).toEqual(["2026-06-30", "2027-06-30", "2028-06-30"]);
  });
});
