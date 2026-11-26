import { describe, expect, it } from "vitest";
import { holidaySet } from "./holiday-set";
import { isBusinessDay } from "./is-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

// 1 Jun 2026 is a Monday; 5 Jun is a Friday; 6 and 7 Jun are the weekend.
const none = new Set<string>();

describe("isBusinessDay", () => {
  it("treats Monday to Friday as business days by default", () => {
    expect(isBusinessDay("2026-06-02", none)).toBe(true);
    expect(isBusinessDay("2026-06-05", none)).toBe(true);
  });

  it("treats Saturday and Sunday as non-business days by default", () => {
    expect(isBusinessDay("2026-06-06", none)).toBe(false);
    expect(isBusinessDay("2026-06-07", none)).toBe(false);
  });

  it("uses the supplied weekend days", () => {
    expect(isBusinessDay("2026-06-05", none, [5, 6])).toBe(false);
    expect(isBusinessDay("2026-06-07", none, [5, 6])).toBe(true);
  });

  it("treats a holiday given as a midnight-SGT instant as a non-business day", () => {
    expect(isBusinessDay("2026-06-02", holidaySet([singaporeMidnight("2026-06-02")]))).toBe(false);
  });

  it("treats a holiday stored as UTC midnight (how Prisma returns @db.Date) the same way", () => {
    expect(isBusinessDay("2026-06-02", holidaySet([new Date("2026-06-02T00:00:00Z")]))).toBe(false);
  });

  it("matches a midnight-SGT day against a UTC-midnight holiday on the same Singapore day", () => {
    // 00:00 SGT on 2 Jun is 16:00 UTC on 1 Jun, so the day key must come from Singapore, not UTC.
    const key = singaporeDayKey(new Date("2026-06-01T16:00:00Z"));
    expect(isBusinessDay(key, holidaySet([new Date("2026-06-02T00:00:00Z")]))).toBe(false);
  });

  it("does not treat the day before a holiday as a holiday", () => {
    expect(isBusinessDay("2026-06-01", holidaySet([singaporeMidnight("2026-06-02")]))).toBe(true);
  });
});
