import { describe, expect, it } from "vitest";
import { toDateInputValue } from "./to-date-input-value";

describe("toDateInputValue", () => {
  it("uses the Singapore calendar day", () => {
    // 16:30 UTC on 31 Mar is 00:30 on 1 Apr in Singapore.
    expect(toDateInputValue(new Date("2026-03-31T16:30:00Z"))).toBe("2026-04-01");
  });
  it("is empty when there is no date", () => {
    expect(toDateInputValue(null)).toBe("");
    expect(toDateInputValue(undefined)).toBe("");
  });
});
