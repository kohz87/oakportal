import { describe, expect, it } from "vitest";
import { tableScrollWidth } from "./scroll-width";

const WIDTHS = { timingLabel: "7.5rem", companyName: 18, serviceName: 15, feeDescription: 18, expectedLabel: "7rem", amountLabel: "6.5rem", statusLabel: "7.5rem" };

describe("tableScrollWidth", () => {
  it("needs no scroll box when the columns fit even on the narrowest desktop screen", () => {
    expect(tableScrollWidth(["a"], { a: 40 }, true)).toBeUndefined();
  });
  it("gives the width the columns need when they do not fit", () => {
    // three text columns (360) and four fixed ones (7.5, 7, 6.5, 7.5 rem = 28.5rem = 456) plus select (56) and actions (104).
    const keys = ["select", "timingLabel", "companyName", "serviceName", "feeDescription", "expectedLabel", "amountLabel", "statusLabel"];
    expect(tableScrollWidth(keys, WIDTHS, true, 360)).toBe(56 + 456 + 360 + 104);
  });
  it("never stacks: fourteen columns still give one width to scroll", () => {
    const keys = Array.from({ length: 14 }, (_, i) => "k" + i);
    expect(tableScrollWidth(keys, {}, true)).toBe(14 * 120 + 104);
  });
});
