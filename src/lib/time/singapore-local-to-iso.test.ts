import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { singaporeLocalMoment } from "./singapore-local-moment";
import { singaporeLocalToIso } from "./singapore-local-to-iso";

describe("singaporeLocalToIso", () => {
  it("reads the last half hour of a year as Singapore time", () => {
    expect(singaporeLocalToIso("2026-12-31T23:30")).toBe("2026-12-31T15:30:00.000Z");
  });

  it("refuses a day that is not in the month", () => {
    expect(singaporeLocalToIso("2026-02-30T10:00")).toBeNull();
    expect(singaporeLocalToIso("2026-13-01T10:00")).toBeNull();
    expect(singaporeLocalToIso("2026-12-01T24:00")).toBeNull();
  });

  it("refuses empty text and text in another shape", () => {
    expect(singaporeLocalToIso("")).toBeNull();
    expect(singaporeLocalToIso("2026-12-31 23:30")).toBeNull();
    expect(singaporeLocalToIso("2026-12-31T23:30:00")).toBeNull();
  });

  it("is the inverse of singaporeLocalMoment for five instants", () => {
    fc.assert(
      fc.property(fc.date({ min: new Date("2000-01-01T00:00:00Z"), max: new Date("2099-12-31T23:59:59Z"), noInvalidDate: true }), (instant) => {
        const floored = new Date(Math.floor(instant.getTime() / 60000) * 60000);
        expect(singaporeLocalToIso(singaporeLocalMoment(floored))).toBe(floored.toISOString());
      }),
      { numRuns: 5, seed: 20261220 },
    );
  });
});
