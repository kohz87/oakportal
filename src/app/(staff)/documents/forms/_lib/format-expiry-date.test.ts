import { describe, expect, it } from "vitest";
import { formatExpiryDate } from "./format-expiry-date";

describe("formatExpiryDate", () => {
  it("always shows the day, month and year in Singapore time", () => {
    expect(formatExpiryDate(new Date("2026-12-15T05:00:00Z"))).toBe("15 Dec 2026");
    expect(formatExpiryDate(new Date("2026-12-31T17:00:00Z"))).toBe("1 Jan 2027");
  });
});
