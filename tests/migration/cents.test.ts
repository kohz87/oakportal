import { describe, expect, it } from "vitest";
import { decimalToCents } from "../../scripts/migration/migrate/transform/cents";

describe("decimalToCents", () => {
  it("converts whole and fractional amounts without floats", () => {
    expect(decimalToCents("1200")).toBe(BigInt(120000));
    expect(decimalToCents("1200.5")).toBe(BigInt(120050));
    expect(decimalToCents("0.07")).toBe(BigInt(7));
    expect(decimalToCents("19.99")).toBe(BigInt(1999));
  });

  it("rounds half up at the third decimal", () => {
    expect(decimalToCents("0.125")).toBe(BigInt(13));
    expect(decimalToCents("0.124")).toBe(BigInt(12));
    expect(decimalToCents("2.005")).toBe(BigInt(201));
  });

  it("keeps the sign on negative amounts", () => {
    expect(decimalToCents("-3.456")).toBe(BigInt(-346));
  });

  it("returns null for empty input and throws for non-decimal text", () => {
    expect(decimalToCents(null)).toBeNull();
    expect(decimalToCents("")).toBeNull();
    expect(() => decimalToCents("12,00")).toThrow();
  });
});
