import { describe, expect, it } from "vitest";
import { enumeratePrepaidPeriods } from "./enumerate-prepaid-periods";
import { addMonthsToDayKey } from "./add-months";

describe("addMonthsToDayKey", () => {
  it("clamps the day to the end of a shorter month", () => {
    expect(addMonthsToDayKey("2025-01-31", 1)).toBe("2025-02-28");
    expect(addMonthsToDayKey("2025-11-15", 3)).toBe("2026-02-15");
    expect(addMonthsToDayKey("2026-03-01", -12)).toBe("2025-03-01");
  });
});

describe("enumeratePrepaidPeriods with an end date", () => {
  it("makes no period that starts after the end date", () => {
    const periods = enumeratePrepaidPeriods({ cadence: "MONTHLY", startDate: "2026-01-01", from: "2026-01-01", to: "2026-12-31", endDate: "2026-03-15" });
    expect(periods.map((p) => p.billingPeriodKey)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(enumeratePrepaidPeriods({ cadence: "ONE_TIME", startDate: "2026-06-01", from: "2026-01-01", to: "2026-12-31", endDate: "2026-03-15" })).toEqual([]);
  });
});

describe("enumeratePrepaidPeriods", () => {
  it("makes one monthly period per month inside the window", () => {
    const periods = enumeratePrepaidPeriods({ cadence: "MONTHLY", startDate: "2026-01-01", from: "2026-02-01", to: "2026-04-30" });
    expect(periods.map((p) => p.billingPeriodKey)).toEqual(["2026-02", "2026-03", "2026-04"]);
    expect(periods[0]!.expectedDate).toBe("2026-02-01");
  });

  it("keys quarterly and half-yearly periods by calendar part", () => {
    const quarterly = enumeratePrepaidPeriods({ cadence: "QUARTERLY", startDate: "2025-01-01", from: "2025-01-01", to: "2025-12-31" });
    expect(quarterly.map((p) => p.billingPeriodKey)).toEqual(["2025-Q1", "2025-Q2", "2025-Q3", "2025-Q4"]);
    const half = enumeratePrepaidPeriods({ cadence: "SEMI_ANNUALLY", startDate: "2025-01-01", from: "2025-01-01", to: "2025-12-31" });
    expect(half.map((p) => p.billingPeriodKey)).toEqual(["2025-H1", "2025-H2"]);
  });

  it("makes one annual period per year from the start date", () => {
    const periods = enumeratePrepaidPeriods({ cadence: "ANNUALLY", startDate: "2025-04-01", from: "2025-01-01", to: "2026-12-31" });
    expect(periods.map((p) => [p.billingPeriodKey, p.expectedDate])).toEqual([["2025", "2025-04-01"], ["2026", "2026-04-01"]]);
  });

  it("never returns a period before the start date", () => {
    const periods = enumeratePrepaidPeriods({ cadence: "MONTHLY", startDate: "2026-06-01", from: "2025-01-01", to: "2026-07-31" });
    expect(periods[0]!.expectedDate).toBe("2026-06-01");
  });

  it("makes a single period for a one-time fee and nothing for a custom cadence", () => {
    expect(enumeratePrepaidPeriods({ cadence: "ONE_TIME", startDate: "2026-05-05", from: "2026-01-01", to: "2026-12-31" })).toHaveLength(1);
    expect(enumeratePrepaidPeriods({ cadence: "CUSTOM", startDate: "2026-05-05", from: "2026-01-01", to: "2026-12-31" })).toEqual([]);
  });
});
