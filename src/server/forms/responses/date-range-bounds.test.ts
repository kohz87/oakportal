import { describe, expect, it } from "vitest";
import { dateRangeBounds } from "./date-range-bounds";

describe("dateRangeBounds", () => {
  it("starts a Singapore day at its local midnight and ends it at the next midnight", () => {
    const bounds = dateRangeBounds("2026-12-19", "2026-12-19");
    expect(bounds.gte?.toISOString()).toBe("2026-12-18T16:00:00.000Z");
    expect(bounds.lt?.toISOString()).toBe("2026-12-19T16:00:00.000Z");
  });

  it("leaves a side null when its day key is null", () => {
    expect(dateRangeBounds(null, null)).toEqual({ gte: null, lt: null });
    expect(dateRangeBounds("2026-12-01", null).lt).toBeNull();
  });
});
