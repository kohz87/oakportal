import { describe, expect, it } from "vitest";
import { SG_PUBLIC_HOLIDAYS } from "./sg-public-holidays";

describe("SG_PUBLIC_HOLIDAYS", () => {
  it("lists 2026 and 2027 with unique day keys", () => {
    const dates = SG_PUBLIC_HOLIDAYS.map((h) => h.date);
    expect(new Set(dates).size).toBe(dates.length);
    expect(dates.some((d) => d.startsWith("2026-"))).toBe(true);
    expect(dates.some((d) => d.startsWith("2027-"))).toBe(true);
  });

  it("uses real calendar dates", () => {
    for (const { date } of SG_PUBLIC_HOLIDAYS) {
      expect(new Date(date + "T00:00:00Z").toISOString().slice(0, 10)).toBe(date);
    }
  });
});
