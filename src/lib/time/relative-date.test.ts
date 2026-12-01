import { describe, expect, it } from "vitest";
import { formatRelativeDate, formatRelativeDateTime } from "./format";

describe("formatRelativeDate", () => {
  it("is always the absolute date with the year, never Today or a weekday", () => {
    expect(formatRelativeDate(new Date("2026-11-27T05:00:00Z"))).toBe("27 Nov 2026");
    expect(formatRelativeDate(new Date("2026-11-23T05:00:00Z"))).toBe("23 Nov 2026");
    expect(formatRelativeDate(new Date("2020-01-01T05:00:00Z"))).toBe("1 Jan 2020");
  });
});

describe("formatRelativeDateTime", () => {
  it("is always the absolute date and Singapore 24-hour time", () => {
    expect(formatRelativeDateTime(new Date("2026-11-27T01:30:00Z"))).toBe("27 Nov 2026, 09:30");
    expect(formatRelativeDateTime(new Date("2026-11-10T03:24:00Z"))).toBe("10 Nov 2026, 11:24");
  });
});
