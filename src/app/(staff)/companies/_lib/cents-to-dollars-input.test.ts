import { describe, expect, it } from "vitest";
import { centsToDollarsInput } from "./cents-to-dollars-input";

describe("centsToDollarsInput", () => {
  it("puts the decimal point two places from the end", () => {
    expect(centsToDollarsInput("10000000")).toBe("100000.00");
    expect(centsToDollarsInput(5)).toBe("0.05");
    expect(centsToDollarsInput(BigInt(125050))).toBe("1250.50");
  });
  it("is blank when there is no amount", () => {
    expect(centsToDollarsInput(null)).toBe("");
    expect(centsToDollarsInput("")).toBe("");
  });
});
