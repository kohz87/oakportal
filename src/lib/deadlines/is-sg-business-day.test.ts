import { describe, expect, it } from "vitest";
import { isSgBusinessDay as isBusinessDay } from "./is-sg-business-day";
import { singaporeMidnight } from "./singapore-midnight";

// 1 Jun 2026 is a Monday; 5 Jun is a Friday; 6 and 7 Jun are the weekend.
const day = (key: string) => singaporeMidnight(key);

describe("isBusinessDay", () => {
  it("treats Monday to Friday as business days by default", () => {
    expect(isBusinessDay(day("2026-06-02"), [])).toBe(true);
    expect(isBusinessDay(day("2026-06-05"), [])).toBe(true);
  });

  it("treats Saturday and Sunday as non-business days by default", () => {
    expect(isBusinessDay(day("2026-06-06"), [])).toBe(false);
    expect(isBusinessDay(day("2026-06-07"), [])).toBe(false);
  });

  it("uses the supplied weekend days", () => {
    expect(isBusinessDay(day("2026-06-05"), [], [5, 6])).toBe(false);
    expect(isBusinessDay(day("2026-06-07"), [], [5, 6])).toBe(true);
  });

  it("treats a holiday given as a midnight-SGT instant as a non-business day", () => {
    expect(isBusinessDay(day("2026-06-02"), [day("2026-06-02")])).toBe(false);
  });

  it("treats a holiday stored as UTC midnight (how Prisma returns @db.Date) the same way", () => {
    expect(isBusinessDay(day("2026-06-02"), [new Date("2026-06-02T00:00:00Z")])).toBe(false);
  });

  it("matches a midnight-SGT day against a UTC-midnight holiday on the same Singapore day", () => {
    // 00:00 SGT on 2 Jun is 16:00 UTC on 1 Jun, so the day key must come from Singapore, not UTC.
    expect(isBusinessDay(new Date("2026-06-01T16:00:00Z"), [new Date("2026-06-02T00:00:00Z")])).toBe(false);
  });

  it("does not treat the day before a holiday as a holiday", () => {
    expect(isBusinessDay(day("2026-06-01"), [day("2026-06-02")])).toBe(true);
  });
});