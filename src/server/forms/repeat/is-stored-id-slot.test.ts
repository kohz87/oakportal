import { describe, expect, it } from "vitest";
import { isStoredIdSlot } from "./is-stored-id-slot";

describe("isStoredIdSlot", () => {
  it("is true for a kept ID and false for text, a blank, the cleared marker and a list", () => {
    expect(isStoredIdSlot({ masked: "S••••567D", encrypted: "v1:abc" })).toBe(true);
    expect(isStoredIdSlot("S1234567D")).toBe(false);
    expect(isStoredIdSlot("")).toBe(false);
    expect(isStoredIdSlot({ masked: "Not valid, asked again", cleared: true })).toBe(false);
    expect(isStoredIdSlot([{ encrypted: "x" }])).toBe(false);
  });
});
