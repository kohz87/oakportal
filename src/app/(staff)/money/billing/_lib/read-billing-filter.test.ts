import { describe, expect, it } from "vitest";
import { billingRangeMessage } from "./billing-range-message";
import { readBillingFilter } from "./read-billing-filter";

describe("readBillingFilter dates", () => {
  it("keeps real dates", () => {
    expect(readBillingFilter({ from: "2026-02-01", to: "2026-02-28" })).toMatchObject({ from: "2026-02-01", to: "2026-02-28" });
  });
  it("drops impossible dates instead of passing them on", () => {
    const filter = readBillingFilter({ from: "2026-13-01", to: "2026-02-30" });
    expect(filter.from).toBeUndefined();
    expect(filter.to).toBeUndefined();
  });
  it("cuts a very long search", () => {
    expect(readBillingFilter({ q: "x".repeat(500) }).q).toHaveLength(200);
  });
  it("drops a reversed range instead of applying half of it", () => {
    const filter = readBillingFilter({ from: "2026-12-01", to: "2026-01-01" });
    expect(filter.from).toBeUndefined();
    expect(filter.to).toBeUndefined();
    expect(billingRangeMessage({ from: "2026-12-01", to: "2026-01-01" })).toBe("The To date can't be before the From date.");
    expect(billingRangeMessage({ from: "2026-01-01", to: "2026-12-01" })).toBeNull();
  });
});
