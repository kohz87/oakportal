import { describe, expect, it } from "vitest";
import { formatMoneyDecimal } from "./format-money-decimal";

describe("formatMoneyDecimal", () => {
  it("shows at least two decimals with the S$ sign", () => {
    expect(formatMoneyDecimal("1")).toBe("S$1.00");
    expect(formatMoneyDecimal("1.0000")).toBe("S$1.00");
    expect(formatMoneyDecimal("1234.5")).toBe("S$1,234.50");
  });
  it("keeps a par value below a cent", () => {
    expect(formatMoneyDecimal("0.0125")).toBe("S$0.0125");
  });
  it("prefixes other currencies with their code and leaves odd text alone", () => {
    expect(formatMoneyDecimal("2", "USD")).toBe("USD 2.00");
    expect(formatMoneyDecimal("n/a")).toBe("n/a");
  });
});
