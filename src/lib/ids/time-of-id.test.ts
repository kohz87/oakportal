import fc from "fast-check";
import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "./new-id";
import { timeOfId } from "./time-of-id";

afterEach(() => vi.useRealTimers());

describe("timeOfId", () => {
  it("gives the time an id was made", () => {
    vi.useFakeTimers();
    // Later than any id made before in this process, because ids never go backwards.
    let now = Date.UTC(2040, 0, 1);
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1_000_000 }), (step) => {
        now += step;
        vi.setSystemTime(now);
        expect(timeOfId(newId())?.getTime()).toBe(now);
      }),
    );
  });

  it("is null for any other text, and never throws", () => {
    for (const text of ["", "preview", "c", "C" + newId().slice(1), newId() + "0"]) expect(timeOfId(text)).toBeNull();
    fc.assert(fc.property(fc.string(), (text) => void timeOfId(text)));
  });
});
