import { describe, expect, it } from "vitest";
import { normalizeValue } from "../../../scripts/migration/verify/compare/normalize-value";
import { valuesMatch } from "../../../scripts/migration/verify/compare/values-match";

describe("normalizeValue", () => {
  it("treats null and undefined as the same empty value", () => {
    expect(normalizeValue(null)).toBeNull();
    expect(normalizeValue(undefined)).toBeNull();
    expect(valuesMatch(null, undefined)).toBe(true);
  });

  it("compares decimals numerically", () => {
    expect(valuesMatch("12.50", "12.5")).toBe(true);
    expect(valuesMatch("100.0", "100")).toBe(true);
    expect(valuesMatch("12.5", "12.51")).toBe(false);
  });

  it("compares instants by time and ignores how the date is written", () => {
    const a = new Date("2026-11-25T00:00:00.000Z");
    expect(valuesMatch(a, new Date(a.getTime()))).toBe(true);
    expect(valuesMatch(a, new Date("2026-11-26T00:00:00.000Z"))).toBe(false);
  });

  it("compares bigint cents with their text", () => {
    expect(valuesMatch(BigInt(120000), BigInt("120000"))).toBe(true);
    expect(valuesMatch(BigInt(120000), "120000")).toBe(true);
  });

  it("compares JSON with sorted keys", () => {
    expect(valuesMatch({ b: 1, a: [2, { d: 3, c: 4 }] }, { a: [2, { c: 4, d: 3 }], b: 1 })).toBe(true);
    expect(valuesMatch({ a: 1 }, { a: 2 })).toBe(false);
  });

  it("does not treat an empty string as null", () => {
    expect(valuesMatch("", null)).toBe(false);
  });
});
