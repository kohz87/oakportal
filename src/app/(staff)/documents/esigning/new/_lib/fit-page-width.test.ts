import { describe, expect, it } from "vitest";
import { fitPageWidth } from "./fit-page-width";

describe("fitPageWidth", () => {
  it("is 100 for a landscape page, which fills the width of a portrait box", () => {
    expect(fitPageWidth(842, 595, 0.75)).toBe(100);
  });

  it("is 100 for a page with the same shape as the box", () => {
    expect(fitPageWidth(600, 800, 0.75)).toBe(100);
  });

  it("gives the percent of the box width that a portrait page needs, rounded to hundredths", () => {
    expect(fitPageWidth(595, 842, 0.75)).toBe(94.22);
    expect(fitPageWidth(300, 900, 0.75)).toBe(44.44);
  });

  it("is 100 when the page has no size", () => {
    expect(fitPageWidth(0, 0, 0.75)).toBe(100);
    expect(fitPageWidth(-1, 5, 0.75)).toBe(100);
  });
});
