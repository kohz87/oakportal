import { describe, expect, it } from "vitest";
import { formatClockSgt } from "./format-clock-sgt";

describe("formatClockSgt", () => {
  it("gives the clock time in Singapore, 24-hour", () => {
    expect(formatClockSgt(new Date("2026-12-17T06:05:00Z"))).toBe("14:05");
  });

  it("gives midnight as 00:00, not 24:00", () => {
    expect(formatClockSgt(new Date("2026-12-16T16:00:00Z"))).toBe("00:00");
  });
});
