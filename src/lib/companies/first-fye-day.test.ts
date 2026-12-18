import { describe, expect, it } from "vitest";
import { firstFyeDay } from "./first-fye-day";

describe("firstFyeDay", () => {
  it("derives the end from the incorporation date and the year end day and month", () => {
    expect(firstFyeDay("2025-03-04", 31, 12)).toBe("2025-12-31");
    expect(firstFyeDay(new Date("2025-12-31T00:00:00.000Z"), 30, 6)).toBe("2026-06-30");
  });
  it("prefers the earliest stored period that starts on the incorporation date", () => {
    const stored = [
      { periodStart: new Date("2025-03-04T00:00:00.000Z"), periodEnd: new Date("2026-06-30T00:00:00.000Z") },
      { periodStart: "2025-03-04", periodEnd: "2025-12-31" },
      { periodStart: "2025-04-01", periodEnd: "2025-05-31" },
    ];
    expect(firstFyeDay("2025-03-04", 30, 6, stored)).toBe("2025-12-31");
  });
  it("ignores periods that start on another day", () => {
    expect(firstFyeDay("2025-03-04", 31, 12, [{ periodStart: "2025-04-01", periodEnd: "2026-03-31" }])).toBe("2025-12-31");
  });
  it("is null without an incorporation date, or without a year end and no stored period", () => {
    expect(firstFyeDay(null, 31, 12)).toBeNull();
    expect(firstFyeDay("2025-03-04", null, null)).toBeNull();
  });
});
