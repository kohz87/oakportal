import { describe, expect, it } from "vitest";
import { sumEntryTotal } from "./sum-entry-total";

describe("sumEntryTotal", () => {
  it("sums decimals without floating-point drift", () => {
    expect(sumEntryTotal([33.3, 33.3, 33.4], 100)).toEqual({ total: "100", matches: true });
    expect(sumEntryTotal([0.1, 0.2], 0.3)).toEqual({ total: "0.3", matches: true });
  });

  it("skips invalid values, accepts thousands commas, negatives and trims trailing zeros", () => {
    expect(sumEntryTotal(["1,000.50", "-0.50", "x", "", null, "12.500000"], null)).toEqual({
      total: "1012.5",
      matches: null,
    });
    expect(sumEntryTotal(["-5", "-2.5"], null)).toEqual({ total: "-7.5", matches: null });
    expect(sumEntryTotal([], null)).toEqual({ total: "0", matches: null });
  });

  it("checks target equality and skips values or targets with more than 6 decimal places", () => {
    expect(sumEntryTotal(["10", "20"], 30)).toEqual({ total: "30", matches: true });
    expect(sumEntryTotal(["10", "20"], 40)).toEqual({ total: "30", matches: false });
    expect(sumEntryTotal(["1.1234567", "2"], 2)).toEqual({ total: "2", matches: true });
    expect(sumEntryTotal(["1"], 1.1234567)).toEqual({ total: "1", matches: false });
  });
});
