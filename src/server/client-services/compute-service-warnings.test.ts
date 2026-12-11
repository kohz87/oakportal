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
  it("counts the other next steps without a colon or semicolon, and drops the number when it is all of them", () => {
    const steps = [{ tally: "filed by the client", count: 1 }, { tally: "to record or waive", count: 2 }];
    expect(computeServiceWarnings({ ...OK, overdueDeadlines: 4, overdueSteps: steps, bare: true })).toEqual([
      "4 overdue deadlines (1 filed by the client, 2 to record or waive)",
    ]);
    expect(computeServiceWarnings({ ...OK, overdueDeadlines: 2, overdueSteps: [{ tally: "to record or waive", count: 2 }] })).toEqual([
      "2 overdue deadlines: Annual Return (to record or waive)",
    ]);
  });
});
