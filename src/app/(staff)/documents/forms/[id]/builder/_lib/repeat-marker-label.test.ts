import { describe, expect, it } from "vitest";
import { repeatMarkerLabel } from "./repeat-marker-label";

describe("repeatMarkerLabel", () => {
  it("names a repeating section start and end", () => {
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: "repeat_start" })).toBe("Repeating section start");
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: "repeat_end" })).toBe("Repeating section end");
  });

  it("names a block divider as a divider line", () => {
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: "block_divider" })).toBe("Divider line");
  });

  it("gives a plain page break no marker name", () => {
    expect(repeatMarkerLabel({ type: "PAGE_BREAK", inputType: null })).toBeNull();
  });

  it("gives a question no marker name, even one with a repeat input type", () => {
    expect(repeatMarkerLabel({ type: "SHORT_TEXT", inputType: "repeat_end" })).toBeNull();
  });
});
