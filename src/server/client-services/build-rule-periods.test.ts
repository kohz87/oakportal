import { describe, expect, it } from "vitest";
import { buildRulePeriods } from "./build-rule-periods";

const day = (s: string) => new Date(s + "T00:00:00.000Z");
const fyeMay = { financialYearEndMonth: 5, financialYearEndDay: 31 };
const fyeJune = { financialYearEndMonth: 6, financialYearEndDay: 30 };

describe("buildRulePeriods", () => {
  it("keeps the service cadence periods when there is no obligation basis", () => {
    const periods = buildRulePeriods({ basis: null, facts: fyeMay, cadence: "ANNUALLY", startDate: day("2025-01-01"), horizonEnd: day("2026-06-30") });
    expect(periods.map((p) => p.periodKey)).toEqual(["ANNUALLY:2025-01-01", "ANNUALLY:2026-01-01"]);
    expect(periods.every((p) => p.yearOfAssessment === null && p.provisional === false)).toBe(true);
  });

  it("plans FYE 31 May periods for a 1 Jan 2025 service start, ending 31 May 2025 and 31 May 2026 from that start", () => {
    const periods = buildRulePeriods({ basis: "FINANCIAL_PERIOD", facts: fyeMay, cadence: "ANNUALLY", startDate: day("2025-01-01"), horizonEnd: day("2026-12-31") });
    expect(periods.map((p) => [p.periodKey, p.periodStart, p.periodEnd])).toEqual([
      ["FY2023-05-31", day("2022-06-01"), day("2023-05-31")],
      ["FY2024-05-31", day("2023-06-01"), day("2024-05-31")],
      ["FY2025-05-31", day("2024-06-01"), day("2025-05-31")],
      ["FY2026-05-31", day("2025-06-01"), day("2026-05-31")],
    ]);
    const dueFromStart = periods.filter((p) => p.periodEnd >= day("2025-01-01")).map((p) => p.periodKey);
    expect(dueFromStart).toEqual(["FY2025-05-31", "FY2026-05-31"]);
  });

  it("includes the year still in progress for FYE 30 June with a 1 July 2026 start", () => {
    const periods = buildRulePeriods({ basis: "FINANCIAL_PERIOD", facts: fyeJune, cadence: "ANNUALLY", startDate: day("2026-07-01"), horizonEnd: day("2028-06-30") });
    const keys = periods.map((p) => p.periodKey);
    expect(keys).toContain("FY2026-06-30");
    expect(keys).toContain("FY2027-06-30");
    expect(periods.find((p) => p.periodKey === "FY2027-06-30")).toMatchObject({ periodStart: day("2026-07-01"), periodEnd: day("2027-06-30") });
  });

  it("uses Form C YA keys for FYE 31 May", () => {
    const periods = buildRulePeriods({ basis: "YEAR_OF_ASSESSMENT", facts: fyeMay, cadence: "ANNUALLY", startDate: day("2025-01-01"), horizonEnd: day("2026-12-31") });
    expect(periods.map((p) => p.periodKey)).toEqual(["YA2024", "YA2025", "YA2026", "YA2027"]);
    expect(periods.find((p) => p.periodKey === "YA2026")).toMatchObject({
      periodStart: day("2024-06-01"),
      periodEnd: day("2025-05-31"),
      yearOfAssessment: 2026,
      provisional: true,
    });
  });

  it("marks only the unconfirmed first period for review", () => {
    const facts = { ...fyeMay, incorporationDate: "2025-02-10" };
    const periods = buildRulePeriods({ basis: "FINANCIAL_PERIOD", facts, cadence: "ANNUALLY", startDate: day("2025-02-10"), horizonEnd: day("2027-12-31") });
    expect(periods.find((p) => p.periodKey === "FY2025-05-31")?.needsReview).toBe(true);
    expect(periods.find((p) => p.periodKey === "FY2026-05-31")?.needsReview).toBe(false);
    const cadence = buildRulePeriods({ basis: null, facts, cadence: "ANNUALLY", startDate: day("2025-01-01"), horizonEnd: day("2026-06-30") });
    expect(cadence.every((p) => p.needsReview === false)).toBe(true);
  });

  it("returns no periods when the FYE is missing", () => {
    expect(buildRulePeriods({ basis: "FINANCIAL_PERIOD", facts: {}, cadence: "ANNUALLY", startDate: day("2025-01-01"), horizonEnd: day("2026-12-31") })).toEqual([]);
  });
});
