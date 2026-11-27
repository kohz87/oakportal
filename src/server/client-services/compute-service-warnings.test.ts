import { describe, expect, it } from "vitest";
import { computeServiceWarnings } from "./compute-service-warnings";

const OK = { serviceName: "Annual Return", hasBillingRule: true, noOwner: false, overdueDeadlines: 0 };

describe("computeServiceWarnings", () => {
  it("has no warnings for a healthy service", () => {
    expect(computeServiceWarnings(OK)).toEqual([]);
  });
  it("flags a missing billing rule, a missing owner and overdue deadlines", () => {
    expect(computeServiceWarnings({ ...OK, hasBillingRule: false, noOwner: true, overdueDeadlines: 2 })).toEqual([
      "No billing rule: Annual Return",
      "No owner",
      "2 overdue deadlines: Annual Return",
    ]);
  });
  it("uses the singular for one overdue deadline", () => {
    expect(computeServiceWarnings({ ...OK, overdueDeadlines: 1 })).toEqual(["1 overdue deadline: Annual Return"]);
  });
});
