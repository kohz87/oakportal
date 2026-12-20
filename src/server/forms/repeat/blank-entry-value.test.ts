import { describe, expect, it } from "vitest";
import { blankEntryValue } from "./blank-entry-value";

describe("blankEntryValue", () => {
  it("returns [] for MULTIPLE_CHOICE and '' for all other types", () => {
    expect(blankEntryValue("MULTIPLE_CHOICE")).toEqual([]);
    expect(blankEntryValue("SHORT_TEXT")).toBe("");
    expect(blankEntryValue("DROPDOWN")).toBe("");
  });
});
