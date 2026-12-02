import { describe, expect, it } from "vitest";
import { isNotYetIncorporated } from "./is-not-yet-incorporated";

// 1 Dec 2026, 23:30 UTC is already 2 Dec in Singapore.
const NOW = new Date("2026-12-01T23:30:00Z");

describe("isNotYetIncorporated", () => {
  it("is true only for a day after today in Singapore", () => {
    expect(isNotYetIncorporated(new Date("2026-12-03T00:00:00Z"), NOW)).toBe(true);
    expect(isNotYetIncorporated(new Date("2026-12-02T00:00:00Z"), NOW)).toBe(false);
    expect(isNotYetIncorporated(new Date("2020-01-01T00:00:00Z"), NOW)).toBe(false);
  });
  it("reads text dates and ignores blank or unreadable ones", () => {
    expect(isNotYetIncorporated("2027-03-15", NOW)).toBe(true);
    expect(isNotYetIncorporated("2026-12-02", NOW)).toBe(false);
    expect(isNotYetIncorporated("", NOW)).toBe(false);
    expect(isNotYetIncorporated(null, NOW)).toBe(false);
    expect(isNotYetIncorporated("soon", NOW)).toBe(false);
    expect(isNotYetIncorporated(new Date("nope"), NOW)).toBe(false);
  });
});
