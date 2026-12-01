import { describe, expect, it } from "vitest";
import { billingPeriodLabel } from "./billing-period-label";

describe("billingPeriodLabel", () => {
  it("writes each period key as words", () => {
    expect(billingPeriodLabel("2026-03")).toBe("Mar 2026");
    expect(billingPeriodLabel("2026-Q1")).toBe("Q1 2026");
    expect(billingPeriodLabel("2026-H2")).toBe("2nd half 2026");
    expect(billingPeriodLabel("YA2026")).toBe("Year of assessment 2026");
    expect(billingPeriodLabel("ONE_TIME:2026-04-01")).toBe("One time, 1 Apr 2026");
  });

  it("leaves a year and unknown keys as they are", () => {
    expect(billingPeriodLabel("2026")).toBe("2026");
    expect(billingPeriodLabel("")).toBe("");
  });
});
