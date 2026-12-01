import { describe, expect, it } from "vitest";
import { compareValues } from "./compare-values";

describe("compareValues", () => {
  it("ignores capitals and compares numbers in text by value", () => {
    expect(compareValues("abzon", "Abzon")).toBe(0);
    expect(compareValues("AI", "Abzon")).toBeGreaterThan(0);
    expect(compareValues("Unit 2", "Unit 10")).toBeLessThan(0);
  });
  it("compares numbers, bigints and dates by value", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
    expect(compareValues(BigInt(5), BigInt(3))).toBe(1);
    expect(compareValues(new Date("2026-01-01"), new Date("2026-02-01"))).toBeLessThan(0);
  });
});
