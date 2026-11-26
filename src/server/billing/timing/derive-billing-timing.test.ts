import { describe, expect, it } from "vitest";
import { deriveBillingTiming } from "./derive-billing-timing";

describe("deriveBillingTiming", () => {
  it("compares the expected day with today for open occurrences", () => {
    expect(deriveBillingTiming("OPEN", "2026-12-01", "2026-11-27")).toBe("UPCOMING");
    expect(deriveBillingTiming("OPEN", "2026-11-27", "2026-11-27")).toBe("DUE");
    expect(deriveBillingTiming("OPEN", "2026-11-01", "2026-11-27")).toBe("OVERDUE");
  });

  it("has no timing state once an occurrence is billed, waived or cancelled", () => {
    expect(deriveBillingTiming("BILLED", "2026-11-01", "2026-11-27")).toBeNull();
    expect(deriveBillingTiming("WAIVED", "2026-11-01", "2026-11-27")).toBeNull();
  });
});
