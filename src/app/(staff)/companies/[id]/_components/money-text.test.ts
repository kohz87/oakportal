import { describe, expect, it } from "vitest";
import { moneyText } from "./money-text";

describe("moneyText", () => {
  it("formats cents as SGD", () => {
    expect(moneyText("120000")).toBe("S$1,200.00");
    expect(moneyText(5, "SGD")).toBe("S$0.05");
  });
  it("reads missing amounts as not set", () => {
    expect(moneyText(null)).toBe("Not set");
    expect(moneyText("")).toBe("Not set");
  });
});
