import { describe, expect, it } from "vitest";
import { adjustToBusinessDay } from "./adjust-to-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

// 31 May 2026 is a Sunday; 1 Jun is an in-lieu holiday on the Monday.
const holidays = [new Date("2026-06-01T00:00:00Z")];
const sunday = singaporeMidnight("2026-05-31");

describe("adjustToBusinessDay", () => {
  it("keeps the day for NONE and for null", () => {
    expect(singaporeDayKey(adjustToBusinessDay(sunday, "NONE", holidays))).toBe("2026-05-31");
    expect(singaporeDayKey(adjustToBusinessDay(sunday, null, holidays))).toBe("2026-05-31");
  });

  it("moves forward for NEXT", () => {
    expect(singaporeDayKey(adjustToBusinessDay(sunday, "NEXT", holidays))).toBe("2026-06-02");
  });

  it("moves back for PREVIOUS", () => {
    expect(singaporeDayKey(adjustToBusinessDay(sunday, "PREVIOUS", holidays))).toBe("2026-05-29");
  });

  it("leaves a business day unchanged for NEXT and PREVIOUS", () => {
    const tuesday = singaporeMidnight("2026-06-02");
    expect(singaporeDayKey(adjustToBusinessDay(tuesday, "NEXT", holidays))).toBe("2026-06-02");
    expect(singaporeDayKey(adjustToBusinessDay(tuesday, "PREVIOUS", holidays))).toBe("2026-06-02");
  });

  it("rejects an unknown adjustment instead of skipping it", () => {
    expect(() => adjustToBusinessDay(sunday, "FOLLOWING", holidays)).toThrow(RangeError);
  });
});
