import { describe, expect, it } from "vitest";
import { expiresAtFromDays } from "./expires-at-from-days";

describe("expiresAtFromDays", () => {
  const now = new Date("2026-11-27T02:00:00Z");

  it("adds the days to now", () => {
    expect(expiresAtFromDays(14, now)?.toISOString()).toBe("2026-12-11T02:00:00.000Z");
  });

  it("is null for zero days, meaning never", () => {
    expect(expiresAtFromDays(0, now)).toBeNull();
  });

  it("is null for negative days", () => {
    expect(expiresAtFromDays(-1, now)).toBeNull();
  });
});
