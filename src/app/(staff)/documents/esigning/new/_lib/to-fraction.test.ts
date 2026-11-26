import { describe, expect, it } from "vitest";
import { toFraction } from "./to-fraction";

describe("toFraction", () => {
  it("divides by the page size", () => {
    expect(toFraction(150, 600)).toBe(0.25);
  });

  it("is zero when the page has no size yet", () => {
    expect(toFraction(150, 0)).toBe(0);
  });
});
