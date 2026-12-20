import { describe, expect, it } from "vitest";
import { laterOf } from "./later-of";

describe("laterOf", () => {
  it("keeps the later date, whichever side it is on", () => {
    const early = new Date("2027-01-01T00:00:00Z");
    const late = new Date("2027-03-01T00:00:00Z");
    expect(laterOf(late, early)).toBe(late);
    expect(laterOf(early, late)).toBe(late);
  });
});
