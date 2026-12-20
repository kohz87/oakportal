import { describe, expect, it } from "vitest";
import { isPageBoundary } from "@/server/forms/is-page-boundary";

describe("isPageBoundary", () => {
  it("is not a boundary when a PAGE_BREAK row is a repeat_start marker", () => {
    expect(isPageBoundary({ type: "PAGE_BREAK", inputType: "repeat_start" })).toBe(false);
  });

  it("is not a boundary when a PAGE_BREAK row is a repeat_end marker", () => {
    expect(isPageBoundary({ type: "PAGE_BREAK", inputType: "repeat_end" })).toBe(false);
  });

  it("is not a boundary when a PAGE_BREAK row is a block_divider (Oakcloud draws a line, not a new page)", () => {
    expect(isPageBoundary({ type: "PAGE_BREAK", inputType: "block_divider" })).toBe(false);
  });

  it.each([null, undefined, "garbage"])("is a boundary for a PAGE_BREAK with inputType %j", (inputType) => {
    expect(isPageBoundary({ type: "PAGE_BREAK", inputType })).toBe(true);
  });

  it("is not a boundary for any other field type", () => {
    expect(isPageBoundary({ type: "SHORT_TEXT", inputType: null })).toBe(false);
  });
});
