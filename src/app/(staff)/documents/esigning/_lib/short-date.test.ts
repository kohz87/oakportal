import { describe, expect, it } from "vitest";
import { shortDate } from "./short-date";

describe("shortDate", () => {
  it("gives the day, the month and a two-digit year in Singapore time", () => {
    expect(shortDate(new Date("2026-12-03T02:00:00Z"))).toBe("3 Dec 26");
    expect(shortDate(new Date("2026-12-02T16:30:00Z"))).toBe("3 Dec 26");
    expect(shortDate(new Date("2007-01-01T02:00:00Z"))).toBe("1 Jan 07");
  });
});
