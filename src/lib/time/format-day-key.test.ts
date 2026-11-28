import { describe, expect, it } from "vitest";
import { formatDayKey } from "./format-day-key";

describe("formatDayKey", () => {
  it("shows a day key as a Singapore date", () => {
    expect(formatDayKey("2026-11-25")).toBe("25 Nov 2026");
    expect(formatDayKey("2026-08-09")).toBe("9 Aug 2026");
    expect(formatDayKey("2026-01-01")).toBe("1 Jan 2026");
  });
  it("gives an empty string for a missing key", () => {
    expect(formatDayKey(null)).toBe("");
    expect(formatDayKey(undefined)).toBe("");
    expect(formatDayKey("")).toBe("");
  });
});
