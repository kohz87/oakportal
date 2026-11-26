
import { describe, expect, it } from "vitest";
import { resolveCycles } from "./resolve-cycles";

describe("resolveCycles", () => {
  it("steps quarterly from the range start and cuts the last cycle at the range end", () => {
    const cycles = resolveCycles({ schemaVersion: 1, kind: "QUARTERLY" }, { start: "2026-01-01", end: "2026-08-15" });
    expect(cycles).toEqual([
      { start: "2026-01-01", end: "2026-03-31" },
      { start: "2026-04-01", end: "2026-06-30" },
      { start: "2026-07-01", end: "2026-08-15" },
    ]);
  });
  it("treats ANNUALLY with an interval of 2 as a two-year step", () => {
    const cycles = resolveCycles({ schemaVersion: 1, kind: "ANNUALLY", interval: 2 }, { start: "2025-04-01", end: "2029-03-31" });
    expect(cycles.map((c) => c.start)).toEqual(["2025-04-01", "2027-04-01"]);
  });
  it("returns the whole range for ONE_TIME", () => {
    expect(resolveCycles({ schemaVersion: 1, kind: "ONE_TIME" }, { start: "2026-01-01", end: "2026-12-31" })).toEqual([
      { start: "2026-01-01", end: "2026-12-31" },
    ]);
  });
  it("does not drift a month-end start across short months", () => {
    const cycles = resolveCycles({ schemaVersion: 1, kind: "MONTHLY" }, { start: "2026-01-31", end: "2026-04-30" });
    expect(cycles.map((c) => c.start)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });
});
