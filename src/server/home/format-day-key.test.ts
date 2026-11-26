import { describe, expect, it } from "vitest";
import { formatDayKey } from "./format-day-key";

describe("formatDayKey", () => {
  it("shows a day key as a Singapore date", () => {
    expect(formatDayKey("2026-11-25")).toBe("25 Nov 2026");
  });
});
