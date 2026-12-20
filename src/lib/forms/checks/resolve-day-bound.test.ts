import { describe, expect, it } from "vitest";
import { resolveDayBound } from "./resolve-day-bound";

describe("resolveDayBound", () => {
  const today = "2026-12-20";

  it("reads today in any case, trimmed", () => {
    expect(resolveDayBound("today", today)).toBe(today);
    expect(resolveDayBound(" Today ", today)).toBe(today);
  });

  it("keeps a real day", () => {
    expect(resolveDayBound("2026-12-31", today)).toBe("2026-12-31");
  });

  it("refuses everything else", () => {
    expect(resolveDayBound("2026-02-30", today)).toBeUndefined();
    expect(resolveDayBound(5, today)).toBeUndefined();
    expect(resolveDayBound(null, today)).toBeUndefined();
    expect(resolveDayBound("", today)).toBeUndefined();
  });
});
