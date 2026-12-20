import { describe, expect, it } from "vitest";
import { isClearedSlot } from "./is-cleared-slot";

describe("isClearedSlot", () => {
  it("is true only for the cleared marker", () => {
    expect(isClearedSlot({ cleared: true })).toBe(true);
    expect(isClearedSlot({ cleared: false })).toBe(false);
    expect(isClearedSlot("")).toBe(false);
    expect(isClearedSlot(null)).toBe(false);
  });
});
