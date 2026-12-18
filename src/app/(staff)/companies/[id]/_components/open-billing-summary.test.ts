import { describe, expect, it } from "vitest";
import { openBillingSummary } from "./open-billing-summary";

describe("openBillingSummary", () => {
  it("counts and adds the open rows only", () => {
    const items = [
      { status: "OPEN", amountCents: 500 },
      { status: "OPEN", amountCents: 400 },
      { status: "BILLED", amountCents: 900 },
      { status: "WAIVED", amountCents: 100 },
      { status: "CANCELLED", amountCents: 100 },
    ];
    expect(openBillingSummary(items)).toEqual({ count: 2, cents: 900 });
  });

  it("is zero with no rows", () => {
    expect(openBillingSummary([])).toEqual({ count: 0, cents: 0 });
  });
});
