import { describe, expect, it } from "vitest";
import { timeRemainingText } from "./time-remaining-text";

const NOW = new Date("2026-12-12T02:00:00Z");
const after = (ms: number) => new Date(NOW.getTime() + ms);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe("timeRemainingText", () => {
  it("says no limit, expired and less than an hour", () => {
    expect(timeRemainingText(null, NOW)).toBe("No limit");
    expect(timeRemainingText(after(-1), NOW)).toBe("Expired");
    expect(timeRemainingText(after(0), NOW)).toBe("Expired");
    expect(timeRemainingText(after(30 * 60 * 1000), NOW)).toBe("Less than an hour");
  });

  it("counts hours", () => {
    expect(timeRemainingText(after(HOUR), NOW)).toBe("1 hour");
    expect(timeRemainingText(after(5 * HOUR + 10 * 60 * 1000), NOW)).toBe("5 hours");
  });

  it("counts days, and hours only when some are left over", () => {
    expect(timeRemainingText(after(DAY), NOW)).toBe("1 day");
    expect(timeRemainingText(after(DAY + HOUR), NOW)).toBe("1 day 1 hour");
    expect(timeRemainingText(after(3 * DAY + 4 * HOUR), NOW)).toBe("3 days 4 hours");
    expect(timeRemainingText(after(3 * DAY), NOW)).toBe("3 days");
  });
});
