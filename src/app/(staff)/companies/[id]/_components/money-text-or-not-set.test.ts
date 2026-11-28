import { describe, expect, it } from "vitest";
import { moneyTextOrNotSet } from "./money-text-or-not-set";

describe("moneyTextOrNotSet", () => {
  it("formats cents as SGD", () => {
    expect(moneyTextOrNotSet("120000")).toBe("S$1,200.00");
    expect(moneyTextOrNotSet(5, "SGD")).toBe("S$0.05");
  });
  it("reads missing amounts as not set", () => {
    expect(moneyTextOrNotSet(null)).toBe("Not set");
    expect(moneyTextOrNotSet("")).toBe("Not set");
  });
});
