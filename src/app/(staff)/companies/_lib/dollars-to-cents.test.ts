import { describe, expect, it } from "vitest";
import { dollarsToCents } from "./dollars-to-cents";

describe("dollarsToCents", () => {
  it("converts whole and decimal amounts", () => {
    expect(dollarsToCents("100000")).toBe("10000000");
    expect(dollarsToCents("1,250.5")).toBe("125050");
    expect(dollarsToCents("0.07")).toBe("7");
  });
  it("returns text that is not an amount unchanged", () => {
    expect(dollarsToCents("abc")).toBe("abc");
    expect(dollarsToCents("1.234")).toBe("1.234");
    expect(dollarsToCents("")).toBe("");
  });
});
