import { describe, expect, it } from "vitest";
import { dayKeyDifference } from "./day-key-difference";

describe("dayKeyDifference", () => {
  it("counts whole days forward and backward", () => {
    expect(dayKeyDifference("2026-11-20", "2026-11-25")).toBe(5);
    expect(dayKeyDifference("2026-11-25", "2026-11-20")).toBe(-5);
    expect(dayKeyDifference("2026-02-27", "2026-03-01")).toBe(2);
  });
});
