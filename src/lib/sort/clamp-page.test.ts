import { describe, expect, it } from "vitest";
import { clampPage } from "./clamp-page";

describe("clampPage", () => {
  it("keeps a page in range", () => {
    expect(clampPage(2, 120, 50)).toBe(2);
    expect(clampPage(3, 120, 50)).toBe(3);
  });
  it("brings a page past the end back to the last page", () => {
    expect(clampPage(9, 120, 50)).toBe(3);
    expect(clampPage(5, 50, 50)).toBe(1);
  });
  it("reads an empty list, page 0 or a bad number as page 1", () => {
    expect(clampPage(4, 0, 50)).toBe(1);
    expect(clampPage(0, 120, 50)).toBe(1);
    expect(clampPage(Number.NaN, 120, 50)).toBe(1);
  });
});
