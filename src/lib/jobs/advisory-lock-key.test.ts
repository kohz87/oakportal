import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { advisoryLockKey } from "./advisory-lock-key";

describe("advisoryLockKey", () => {
  it("is a stable 32-bit integer for any name", () => {
    fc.assert(
      fc.property(fc.string(), (name) => {
        const key = advisoryLockKey(name);
        expect(Number.isInteger(key)).toBe(true);
        expect(key).toBeGreaterThanOrEqual(-(2 ** 31));
        expect(key).toBeLessThan(2 ** 31);
        expect(advisoryLockKey(name)).toBe(key);
      }),
    );
  });
});
