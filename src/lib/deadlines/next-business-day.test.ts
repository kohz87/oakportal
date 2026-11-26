import { describe, expect, it } from "vitest";
import { nextBusinessDay } from "./next-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

describe("nextBusinessDay", () => {
  it("skips the weekend after a Friday", () => {
    const next = nextBusinessDay(singaporeMidnight("2026-06-05"), []);
    expect(singaporeDayKey(next)).toBe("2026-06-08");
    expect(next.toISOString()).toBe("2026-06-07T16:00:00.000Z");
  });

  it("skips a holiday that follows the weekend", () => {
    const next = nextBusinessDay(singaporeMidnight("2026-06-05"), [new Date("2026-06-08T00:00:00Z")]);
    expect(singaporeDayKey(next)).toBe("2026-06-09");
  });

  it("returns the next day when it is a business day", () => {
    expect(singaporeDayKey(nextBusinessDay(singaporeMidnight("2026-06-02"), []))).toBe("2026-06-03");
  });

  it("skips the Sunday holiday and the in-lieu Monday", () => {
    const holidays = [new Date("2026-05-31T00:00:00Z"), new Date("2026-06-01T00:00:00Z")];
    expect(singaporeDayKey(nextBusinessDay(singaporeMidnight("2026-05-29"), holidays))).toBe("2026-06-02");
  });
});
