import { describe, expect, it } from "vitest";
import { parseAmountCents } from "./parse-amount-cents";

describe("parseAmountCents", () => {
  it("reads dollars with or without cents and separators", () => {
    expect(parseAmountCents("2,200.50")).toBe(220050);
    expect(parseAmountCents("S$2200")).toBe(220000);
    expect(parseAmountCents("0.5")).toBe(50);
    expect(parseAmountCents("0")).toBe(0);
  });

  it("rejects anything that is not an amount", () => {
    expect(parseAmountCents("")).toBeNull();
    expect(parseAmountCents("12.345")).toBeNull();
    expect(parseAmountCents("-4")).toBeNull();
    expect(parseAmountCents("abc")).toBeNull();
  });
});
