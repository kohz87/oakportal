import { describe, expect, it } from "vitest";
import { toDateOnlyColumn, toDayKey } from "../../scripts/migration/migrate/transform/date-only";

describe("date-only transforms", () => {
  it("keeps the calendar day of a YYYY-MM-DD value", () => {
    expect(toDayKey("2026-11-25")).toBe("2026-11-25");
    expect(toDayKey("2026-11-25T00:00:00.000Z")).toBe("2026-11-25");
  });

  it("reads an instant on the Singapore calendar day", () => {
    // 2026-11-24 17:00 UTC is 2026-11-25 01:00 in Singapore.
    expect(toDayKey(new Date("2026-11-24T17:00:00.000Z"))).toBe("2026-11-25");
  });

  it("stores a day as UTC midnight of that day", () => {
    expect(toDateOnlyColumn("2026-11-25")?.toISOString()).toBe("2026-11-25T00:00:00.000Z");
    expect(toDateOnlyColumn(null)).toBeNull();
  });

  it("refuses text that is not a date", () => {
    expect(() => toDayKey("25/11/2026")).toThrow();
  });
});
