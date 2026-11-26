import { describe, expect, it } from "vitest";
import { deadlineTiming } from "./deadline-timing";

describe("deadlineTiming", () => {
  it("classifies open deadlines against today", () => {
    expect(deadlineTiming("OPEN", "2026-11-26", "2026-11-27")).toBe("OVERDUE");
    expect(deadlineTiming("OPEN", "2026-11-27", "2026-11-27")).toBe("DUE_TODAY");
    expect(deadlineTiming("OPEN", "2026-11-28", "2026-11-27")).toBe("UPCOMING");
  });

  it("has no timing once closed", () => {
    expect(deadlineTiming("COMPLETED", "2026-01-01", "2026-11-27")).toBeNull();
    expect(deadlineTiming("WAIVED", "2026-01-01", "2026-11-27")).toBeNull();
  });
});
