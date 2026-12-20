import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isAcraLockHeld } from "./is-acra-lock-held";

const NOW = new Date("2026-12-20T10:00:00Z");
const FIFTEEN_MINUTES = 15 * 60 * 1000;

describe("isAcraLockHeld", () => {
  it("is free with no heartbeat", () => {
    expect(isAcraLockHeld(null, NOW)).toBe(false);
    expect(isAcraLockHeld(undefined, NOW)).toBe(false);
  });

  it("is held exactly while the heartbeat is under 15 minutes old", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 6 * 60 * 60 * 1000 }), (age) => {
        expect(isAcraLockHeld(new Date(NOW.getTime() - age), NOW)).toBe(age < FIFTEEN_MINUTES);
      }),
    );
  });
});
