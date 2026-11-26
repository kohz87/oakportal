import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_MARGINS, readPageMargins } from "./read-page-margins";

describe("readPageMargins", () => {
  it("reads valid sides and defaults the rest", () => {
    expect(readPageMargins({ top: 30, left: "x" })).toEqual({ ...DEFAULT_PAGE_MARGINS, top: 30 });
    expect(readPageMargins(null)).toEqual(DEFAULT_PAGE_MARGINS);
  });
});

