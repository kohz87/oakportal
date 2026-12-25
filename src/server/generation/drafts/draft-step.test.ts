import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { draftStep } from "./draft-step";

describe("draftStep", () => {
  it("opens a draft of any age at a step there is, never before the work that was done, and never goes back as the old step goes on", () => {
    fc.assert(
      fc.property(fc.constantFrom(undefined, 2 as const, 3 as const), fc.integer({ min: 1, max: 4 }), fc.integer({ min: 1, max: 4 }), (steps, a, b) => {
        const [first, second] = [draftStep({ step: Math.min(a, b), steps }), draftStep({ step: Math.max(a, b), steps })];
        expect([1, 2, 3]).toContain(first);
        expect(first).toBeLessThanOrEqual(second);
      }),
    );
  });

  it("knows the three counts", () => {
    expect([1, 2, 3, 4].map((step) => draftStep({ step }))).toEqual([1, 2, 3, 3]);
    expect([1, 2, 3].map((step) => draftStep({ step, steps: 2 }))).toEqual([2, 3, 3]);
    expect([1, 2, 3].map((step) => draftStep({ step, steps: 3 }))).toEqual([1, 2, 3]);
  });
});
