import { describe, expect, it } from "vitest";
import { parseMoneyToCents } from "./parse-money-to-cents";

describe("parseMoneyToCents", () => {
  it("reads plain, grouped and prefixed amounts as integer cents", () => {
    expect(parseMoneyToCents("1,234.5")).toBe(BigInt(123450));
    expect(parseMoneyToCents("1234.50")).toBe(BigInt(123450));
    expect(parseMoneyToCents("S$1,200.00")).toBe(BigInt(120000));
    expect(parseMoneyToCents("SGD 12")).toBe(BigInt(1200));
    expect(parseMoneyToCents("USD 12.05")).toBe(BigInt(1205));
    expect(parseMoneyToCents("1.")).toBe(BigInt(100));
  });

  it("keeps the sign for credit amounts", () => {
    expect(parseMoneyToCents("-12")).toBe(BigInt(-1200));
    expect(parseMoneyToCents("-0.5")).toBe(BigInt(-50));
  });

  it("refuses text that is not an amount with at most two decimals", () => {
    expect(parseMoneyToCents("12.345")).toBeNull();
    expect(parseMoneyToCents("1,23")).toBeNull();
    expect(parseMoneyToCents("abc")).toBeNull();
    expect(parseMoneyToCents("")).toBeNull();
    expect(parseMoneyToCents("1e3")).toBeNull();
  });

  it("refuses amounts with more than 12 whole digits", () => {
    expect(parseMoneyToCents("999999999999.99")).toBe(BigInt("99999999999999"));
    expect(parseMoneyToCents("1,000,000,000,000.00")).toBeNull();
    expect(parseMoneyToCents("999999999999999999999")).toBeNull();
  });
});
