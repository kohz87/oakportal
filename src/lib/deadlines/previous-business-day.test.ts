import { describe, expect, it } from "vitest";
import { previousBusinessDay } from "./previous-business-day";
import { singaporeDayKey } from "./singapore-day-key";
import { singaporeMidnight } from "./singapore-midnight";

describe("previousBusinessDay", () => {
  it("skips the weekend before a Monday", () => {
    expect(singaporeDayKey(previousBusinessDay(singaporeMidnight("2026-06-01"), []))).toBe("2026-05-29");
  });

  it("skips a holiday on the Friday before", () => {
    const prev = previousBusinessDay(singaporeMidnight("2026-06-01"), [new Date("2026-05-29T00:00:00Z")]);
    expect(singaporeDayKey(prev)).toBe("2026-05-28");
  });

  it("returns the midnight-SGT instant of the day found", () => {
    const prev = previousBusinessDay(singaporeMidnight("2026-06-01"), []);
    expect(prev.toISOString()).toBe("2026-05-28T16:00:00.000Z");
  });
});
