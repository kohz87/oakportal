import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { parseAmountCents } from "./parse-amount-cents";
import { centsToAmountText } from "./cents-to-amount-text";

describe("parseAmountCents", () => {
  it("reads whole and two-decimal amounts as exact cents", () => {
    expect(parseAmountCents("220")).toBe(BigInt(22000));
    expect(parseAmountCents("220.00")).toBe(BigInt(22000));
    expect(parseAmountCents("12.5")).toBe(BigInt(1250));
    expect(parseAmountCents(" 1500.05 ")).toBe(BigInt(150005));
  });

  it("rejects amounts with more than two decimals, signs or letters", () => {
    expect(() => parseAmountCents("1.234")).toThrow(ValidationError);
    expect(() => parseAmountCents("-5")).toThrow(ValidationError);
    expect(() => parseAmountCents("S$5")).toThrow(ValidationError);
  });

  it("formats cents back to two-decimal text", () => {
    expect(centsToAmountText(BigInt(22000))).toBe("220.00");
    expect(centsToAmountText(BigInt(5))).toBe("0.05");
    expect(centsToAmountText(BigInt(-150))).toBe("-1.50");
  });
});
