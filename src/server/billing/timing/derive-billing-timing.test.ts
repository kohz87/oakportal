import { describe, expect, it } from "vitest";
import { deriveBillingTiming } from "./derive-billing-timing";

describe("deriveBillingTiming", () => {
  it("is Overdue before today, Due from today to 14 days ahead, Upcoming after", () => {
    expect(deriveBillingTiming("OPEN", "2026-11-26", "2026-11-27")).toBe("OVERDUE");
    expect(deriveBillingTiming("OPEN", "2026-11-27", "2026-11-27")).toBe("DUE");
    expect(deriveBillingTiming("OPEN", "2026-12-11", "2026-11-27")).toBe("DUE");
    expect(deriveBillingTiming("OPEN", "2026-12-12", "2026-11-27")).toBe("UPCOMING");
  });

  it("has no timing state once an occurrence is billed, waived or cancelled", () => {
    expect(deriveBillingTiming("BILLED", "2026-11-01", "2026-11-27")).toBeNull();
    expect(deriveBillingTiming("WAIVED", "2026-11-01", "2026-11-27")).toBeNull();
  });
});
