import { describe, expect, it } from "vitest";
import { rateStaleness } from "./rate-staleness";

describe("rateStaleness", () => {
  it("is fresh within 45 days and stale after", () => {
    expect(rateStaleness("2026-11-01", "2026-12-01")).toEqual({ daysOld: 30, stale: false });
    expect(rateStaleness("2026-10-17", "2026-12-01")).toEqual({ daysOld: 45, stale: false });
    expect(rateStaleness("2026-09-01", "2026-12-01")).toEqual({ daysOld: 91, stale: true });
  });
  it("counts no rate at all as stale, and a future-dated rate as fresh", () => {
    expect(rateStaleness(null, "2026-12-01")).toEqual({ daysOld: null, stale: true });
    expect(rateStaleness("2026-12-05", "2026-12-01")).toEqual({ daysOld: 0, stale: false });
  });
});
