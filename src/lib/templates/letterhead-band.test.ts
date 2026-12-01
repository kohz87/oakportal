import { describe, expect, it } from "vitest";
import { letterheadBand } from "./letterhead-band";

describe("letterheadBand", () => {
  it("never prints a picture for a missing or literal null source", () => {
    expect(letterheadBand("<p>Firm</p>", null)).toBe("<p>Firm</p>");
    expect(letterheadBand("<p>Firm</p>", "null")).toBe("<p>Firm</p>");
  });
  it("prints the picture when there is one", () => {
    expect(letterheadBand(null, "data:image/png;base64,AAAA")).toContain('<img src="data:image/png;base64,AAAA"');
  });
});
