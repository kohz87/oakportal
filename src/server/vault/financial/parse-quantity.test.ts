import { describe, expect, it } from "vitest";
import { parseQuantity } from "./parse-quantity";

describe("parseQuantity", () => {
  it("normalises to four decimal places", () => {
    expect(parseQuantity("2")).toBe("2.0000");
    expect(parseQuantity(" 1.5 ")).toBe("1.5000");
    expect(parseQuantity("0.0001")).toBe("0.0001");
  });

  it("refuses more than four places or non-numbers", () => {
    expect(parseQuantity("1.23456")).toBeNull();
    expect(parseQuantity("two")).toBeNull();
    expect(parseQuantity("")).toBeNull();
  });
});
