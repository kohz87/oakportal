import { describe, expect, it } from "vitest";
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
});
