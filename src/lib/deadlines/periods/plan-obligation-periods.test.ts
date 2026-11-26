import { describe, expect, it } from "vitest";
import { planFinancialPeriods } from "./plan-financial-periods";
import { planObligationPeriods } from "./plan-obligation-periods";

describe("planObligationPeriods", () => {
  it("groups an explicit multi-YA allocation by assessment year", () => {
    const plan = planFinancialPeriods(
      { confirmedPeriods: [{ start: "2024-06-01", end: "2025-12-31", source: "CONFIRMED", yearsOfAssessment: [2025, 2026] }] },
      "2025-01-01",
      "2026-12-31",
    );
    const byYear = planObligationPeriods("YEAR_OF_ASSESSMENT", plan.periods);
    expect(byYear.map((period) => [period.periodKey, period.reviewReasons])).toEqual([
      ["YA2025", ["MULTIPLE_YEARS_OF_ASSESSMENT"]],
      ["YA2026", ["MULTIPLE_YEARS_OF_ASSESSMENT"]],
    ]);
  });

  it("does not fabricate a prior YA for a company incorporated in 2026", () => {
    const plan = planFinancialPeriods(
      { financialYearEndMonth: 3, financialYearEndDay: 31, incorporationDate: "2026-02-10" },
      "2025-01-01",
      "2027-12-31",
    );
    const years = planObligationPeriods("YEAR_OF_ASSESSMENT", plan.periods).map((period) => period.yearOfAssessment);
    expect(years).not.toContain(2026);
  });

  it("keys FINANCIAL_PERIOD obligations by the financial period end", () => {
    const plan = planFinancialPeriods({ financialYearEndMonth: 5, financialYearEndDay: 31 }, "2025-01-01", "2026-12-31");
    const periods = planObligationPeriods("FINANCIAL_PERIOD", plan.periods);
    expect(periods.map((period) => [period.periodKey, period.start, period.end, period.yearOfAssessment])).toEqual([
      ["FY2025-05-31", "2024-06-01", "2025-05-31", 2026],
      ["FY2026-05-31", "2025-06-01", "2026-05-31", 2027],
    ]);
  });

  it("keys Form C obligations by YA with the financial period as the start and end", () => {
    const plan = planFinancialPeriods({ financialYearEndMonth: 5, financialYearEndDay: 31 }, "2023-01-01", "2026-12-31");
    const periods = planObligationPeriods("YEAR_OF_ASSESSMENT", plan.periods);
    expect(periods.map((period) => period.periodKey)).toEqual(["YA2024", "YA2025", "YA2026", "YA2027"]);
    expect(periods.find((period) => period.periodKey === "YA2026")).toMatchObject({ start: "2024-06-01", end: "2025-05-31", yearOfAssessment: 2026 });
  });
});
