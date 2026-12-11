import { describe, expect, it } from "vitest";
import { repeatMarkerLabel } from "./repeat-marker-label";

describe("repeatMarkerLabel", () => {
  it("names a repeat-group start and end", () => {
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: "repeat_start" })).toBe("Repeat group start");
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: "repeat_end" })).toBe("Repeat group end");
  });

  it("gives a plain page break no marker name", () => {
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: null })).toBeNull();
  });

  it("gives a question no marker name, even one with a repeat input type", () => {
    expect(repeatMarkerLabel({ type: "SHORT_TEXT", inputType: "repeat_end" })).toBeNull();
  });
});
