import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { automationMayRunForEvent } from "./automation-may-run-for-event";

describe("automationMayRunForEvent (property over timestamps)", () => {
  it("is true exactly when enabledAt is at or before occurredAt, and false when there is no enabledAt", () => {
    fc.assert(
      fc.property(fc.integer({ min: -1_000_000, max: 1_000_000 }), fc.integer({ min: -1_000_000, max: 1_000_000 }), (enabled, occurred) => {
        const expected = enabled <= occurred;
        expect(automationMayRunForEvent(new Date(enabled), new Date(occurred))).toBe(expected);
        expect(automationMayRunForEvent(null, new Date(occurred))).toBe(false);
      }),
    );
  });
});
