import { describe, expect, it } from "vitest";
import { clampDay } from "./clamp-day";

describe("clampDay", () => {
  it("keeps a day that is inside the bounds, or has no bounds", () => {
    expect(clampDay("2026-12-05")).toBe("2026-12-05");
    expect(clampDay("2026-12-05", "", "")).toBe("2026-12-05");
    expect(clampDay("2026-12-05", "2026-12-05", "2026-12-05")).toBe("2026-12-05");
  });
  it("moves a day before min to min, and a day after max to max", () => {
    expect(clampDay("2026-12-05", "2026-12-10")).toBe("2026-12-10");
    expect(clampDay("2026-12-05", undefined, "2026-12-01")).toBe("2026-12-01");
  });
});
