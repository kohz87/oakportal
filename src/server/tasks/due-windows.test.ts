import { describe, expect, it } from "vitest";
import { dayKeyToDbDate as parseDateOnly } from "@/lib/deadlines/day-key-to-db-date";
import { toStoredDate as singaporeDay } from "@/lib/deadlines/to-stored-date";
import { dueThisWeekRange } from "./due-this-week-range";
import { endOfWeek } from "./end-of-week";
import { overdueBefore } from "./overdue-before";

// 27 Nov 2026 is a Friday. 12:00 in Singapore is 04:00 UTC.
const FRIDAY_NOON_SG = new Date("2026-11-27T04:00:00Z");

describe("due windows", () => {
  it("reads today as the Singapore calendar day", () => {
    expect(singaporeDay(FRIDAY_NOON_SG).toISOString()).toBe("2026-11-27T00:00:00.000Z");
    // 18:30 UTC on 26 Nov is already 27 Nov in Singapore.
    expect(singaporeDay(new Date("2026-11-26T18:30:00Z")).toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });

  it("ends the week on Sunday", () => {
    expect(endOfWeek(parseDateOnly("2026-11-27")).toISOString()).toBe("2026-11-29T00:00:00.000Z");
    expect(endOfWeek(parseDateOnly("2026-11-29")).toISOString()).toBe("2026-11-29T00:00:00.000Z");
    expect(endOfWeek(parseDateOnly("2026-11-30")).toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  it("covers today through Sunday, and overdue is before today", () => {
    const range = dueThisWeekRange(FRIDAY_NOON_SG);
    expect(range.gte.toISOString()).toBe("2026-11-27T00:00:00.000Z");
    expect(range.lte.toISOString()).toBe("2026-11-29T00:00:00.000Z");
    expect(overdueBefore(FRIDAY_NOON_SG).toISOString()).toBe("2026-11-27T00:00:00.000Z");
  });
});
