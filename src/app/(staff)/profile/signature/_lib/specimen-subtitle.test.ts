import { describe, expect, it } from "vitest";
import { specimenSubtitle } from "./specimen-subtitle";

const SAVED_AT = new Date("2026-12-01T04:00:00Z");
const IMAGE = "data:image/png;base64,AA==";

describe("specimenSubtitle", () => {
  it("has no subtitle when nothing is saved", () => {
    expect(specimenSubtitle(null, null)).toBeUndefined();
    expect(specimenSubtitle(null, SAVED_AT)).toBeUndefined();
  });

  it("has no subtitle without a save date", () => {
    expect(specimenSubtitle(IMAGE, null)).toBeUndefined();
  });

  it("shows when a saved signature was last updated", () => {
    expect(specimenSubtitle(IMAGE, SAVED_AT)).toBe("Saved · last updated 1 Dec 2026");
  });

});
