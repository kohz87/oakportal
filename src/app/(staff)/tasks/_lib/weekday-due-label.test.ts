import { describe, expect, it } from "vitest";
import { weekdayDueLabel } from "./weekday-due-label";

describe("weekdayDueLabel", () => {
  it("shows the weekday with the date", () => {
    expect(weekdayDueLabel(new Date("2026-11-26T00:00:00.000Z"))).toBe("Thu 26 Nov 2026");
    expect(weekdayDueLabel(new Date("2026-12-01T00:00:00.000Z"))).toBe("Tue 1 Dec 2026");
  });
});
