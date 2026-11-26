import { describe, expect, it } from "vitest";
import { formatDayKey } from "./format-day-key";

describe("formatDayKey", () => {
  it("formats a Singapore calendar day", () => {
    expect(formatDayKey("2026-08-09")).toBe("9 Aug 2026");
    expect(formatDayKey("2026-01-01")).toBe("1 Jan 2026");
  });
});
