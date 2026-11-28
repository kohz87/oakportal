import { describe, expect, it } from "vitest";
import { cardsTier } from "./cards-tier";

// Billing's default columns (same widths as BillingTable): a table of 880px with a 360px side card.
const BILLING_WIDTHS = { timingLabel: "7.5rem", companyName: 18, familyName: 11, serviceName: 15, feeDescription: 18, periodLabel: "9rem", expectedLabel: "7rem", amountLabel: "6.5rem", statusLabel: "7.5rem", billedLabel: "7rem" };

describe("cardsTier", () => {
  it("does not stack a table at the screen width where it fits", () => {
    // the default columns: need about 880, 360 reserved, 194 chrome: fits from 1434px, so the 1440 tier stacks only below 1440.
    const keys = ["select", "timingLabel", "companyName", "serviceName", "feeDescription", "expectedLabel", "amountLabel", "statusLabel"];
    const tier = cardsTier(keys, BILLING_WIDTHS, true, 360);
    expect(tier).toBeTypeOf("number");
    expect(tier as number).toBeLessThanOrEqual(1440);
  });
  it("picks the tier at or above the width where the table first fits", () => {
    const widths = { a: 40 };
    // need 88 + 104 actions = 192; chrome 194: fits from 386, so always above 900.
    expect(cardsTier(["a"], widths, true)).toBeUndefined();
    // five text columns: need 440+104 = 544, plus a 360px side card = 904 + 194 = 1098: first tier at or above is 1140, not 1100's neighbour below.
    expect(cardsTier(["a", "b", "c", "d", "e"], {}, true, 360)).toBe(1140);
  });
  it("returns all when the table never fits", () => {
    expect(cardsTier(Array.from({ length: 30 }, (_, i) => "k" + i), {}, true)).toBe("all");
  });
});
