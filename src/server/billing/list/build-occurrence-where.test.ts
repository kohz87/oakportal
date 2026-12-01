import { describe, expect, it } from "vitest";
import { buildOccurrenceWhere } from "./build-occurrence-where";

const todayDayKey = "2026-11-27";

describe("buildOccurrenceWhere", () => {
  it("makes Overdue the open rows before today", () => {
    const where = buildOccurrenceWhere({ tab: "overdue", todayDayKey });
    expect(where.status).toBe("OPEN");
    expect(where.AND).toEqual([{ operativeExpectedDate: { lt: new Date("2026-11-27T00:00:00Z") } }]);
  });

  it("makes Due run from today to 14 days ahead and Upcoming start after that", () => {
    const due = buildOccurrenceWhere({ tab: "due", todayDayKey }).AND as unknown[];
    expect(due[0]).toEqual({ operativeExpectedDate: { gte: new Date("2026-11-27T00:00:00Z"), lte: new Date("2026-12-11T00:00:00Z") } });
    const upcoming = buildOccurrenceWhere({ tab: "upcoming", todayDayKey }).AND as unknown[];
    expect(upcoming[0]).toEqual({ operativeExpectedDate: { gt: new Date("2026-12-11T00:00:00Z") } });
  });

  it("gives Cancelled its own tab, so the All count is the sum of the others", () => {
    expect(buildOccurrenceWhere({ tab: "cancelled", todayDayKey }).status).toBe("CANCELLED");
  });

  it("adds the date range and family on top of the tab, and none for All", () => {
    const where = buildOccurrenceWhere({ tab: "all", todayDayKey, from: "2026-01-01", to: "2026-02-01", familyServiceIds: ["s1"] });
    expect(where.status).toBeUndefined();
    expect(where.AND).toHaveLength(2);
  });
});
