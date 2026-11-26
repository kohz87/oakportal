import { describe, expect, it } from "vitest";
import { buildCyclePeriods } from "./build-cycle-periods";

const day = (s: string) => new Date(s + "T00:00:00.000Z");

describe("buildCyclePeriods", () => {
  it("makes one period per year for an annual service up to the horizon", () => {
    const periods = buildCyclePeriods({ cadence: "ANNUALLY", startDate: day("2026-01-01"), horizonEnd: day("2027-06-30") });
    expect(periods.map((p) => p.periodKey)).toEqual(["ANNUALLY:2026-01-01", "ANNUALLY:2027-01-01"]);
    expect(periods[0]?.periodEnd).toEqual(day("2026-12-31"));
    expect(periods[1]?.periodEnd).toEqual(day("2027-12-31"));
  });

  it("makes monthly periods that end the day before the next starts", () => {
    const periods = buildCyclePeriods({ cadence: "MONTHLY", startDate: day("2026-01-31"), horizonEnd: day("2026-03-31") });
    expect(periods.map((p) => p.periodStart)).toEqual([day("2026-01-31"), day("2026-02-28"), day("2026-03-31")]);
    expect(periods[0]?.periodEnd).toEqual(day("2026-02-27"));
  });

  it("returns one period for a one-time service and none for ad hoc", () => {
    expect(buildCyclePeriods({ cadence: "ONE_TIME", startDate: day("2026-05-01"), horizonEnd: day("2027-01-01") })).toHaveLength(1);
    expect(buildCyclePeriods({ cadence: "AD_HOC", startDate: day("2026-05-01"), horizonEnd: day("2027-01-01") })).toEqual([]);
  });
});
