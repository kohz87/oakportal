import { describe, expect, it } from "vitest";
import { formatRelativeDate, formatRelativeDateTime } from "./format";

const NOW = new Date("2026-11-27T02:00:00Z"); // Fri 27 Nov 2026, 10:00 in Singapore

describe("formatRelativeDate", () => {
  it("says Today and Yesterday", () => {
    expect(formatRelativeDate(new Date("2026-11-27T05:00:00Z"), NOW)).toBe("Today");
    expect(formatRelativeDate(new Date("2026-11-26T05:00:00Z"), NOW)).toBe("Yesterday");
  });

  it("says Tomorrow for the next day", () => {
    expect(formatRelativeDate(new Date("2026-11-28T05:00:00Z"), NOW)).toBe("Tomorrow");
  });

  it("uses a short weekday within a week", () => {
    expect(formatRelativeDate(new Date("2026-11-23T05:00:00Z"), NOW)).toBe("Mon 23 Nov");
    expect(formatRelativeDate(new Date("2026-12-04T05:00:00Z"), NOW)).toBe("Fri 4 Dec");
  });

  it("is absolute beyond a week", () => {
    expect(formatRelativeDate(new Date("2026-11-19T05:00:00Z"), NOW)).toBe("19 Nov 2026");
    expect(formatRelativeDate(new Date("2026-12-09T05:00:00Z"), NOW)).toBe("9 Dec 2026");
  });
});

describe("formatRelativeDateTime", () => {
  it("adds the time to the short day", () => {
    expect(formatRelativeDateTime(new Date("2026-11-27T01:30:00Z"), NOW)).toBe("Today 09:30");
    expect(formatRelativeDateTime(new Date("2026-11-26T07:10:00Z"), NOW)).toBe("Yesterday 15:10");
  });

  it("is absolute beyond a week", () => {
    expect(formatRelativeDateTime(new Date("2026-11-10T03:24:00Z"), NOW)).toBe("10 Nov 2026, 11:24");
  });
});
