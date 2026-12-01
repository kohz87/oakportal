import { describe, expect, it } from "vitest";
import { deadlineNeedsCheck } from "./deadline-needs-check";

describe("deadlineNeedsCheck", () => {
  it("is true when the filing status is unconfirmed or the period is provisional", () => {
    expect(deadlineNeedsCheck({ filingStatusUnconfirmed: true })).toBe(true);
    expect(deadlineNeedsCheck({ periodProvisional: true })).toBe(true);
  });

  it("is false otherwise", () => {
    expect(deadlineNeedsCheck({})).toBe(false);
    expect(deadlineNeedsCheck({ filingStatusUnconfirmed: false, periodProvisional: null })).toBe(false);
  });
});
