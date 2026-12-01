import { describe, expect, it } from "vitest";
import { BILLING_STATUS_TABS } from "@/server/billing/billing-constants";
import { BILLING_MAIN_TABS, BILLING_TIMING_TABS } from "./billing-tab-groups";

describe("billing tab groups", () => {
  it("cover every status tab exactly once", () => {
    const all = [...BILLING_MAIN_TABS, ...BILLING_TIMING_TABS];
    expect([...all].sort()).toEqual([...BILLING_STATUS_TABS].sort());
  });
  it("keep the three open timings apart from the outcomes", () => {
    expect(BILLING_TIMING_TABS).toEqual(["upcoming", "due", "overdue"]);
    expect(BILLING_MAIN_TABS).toContain("open");
  });
});
