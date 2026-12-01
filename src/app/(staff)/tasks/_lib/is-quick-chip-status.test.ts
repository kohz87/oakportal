import { describe, expect, it } from "vitest";
import { isQuickChipStatus } from "./is-quick-chip-status";

describe("isQuickChipStatus", () => {
  it("is true when the In progress chip is what shows the status", () => {
    expect(isQuickChipStatus({ quick: undefined, status: "IN_PROGRESS" })).toBe(true);
  });

  it("is false with another quick filter, another status, or no status", () => {
    expect(isQuickChipStatus({ quick: "mine", status: "IN_PROGRESS" })).toBe(false);
    expect(isQuickChipStatus({ quick: undefined, status: "PAUSED" })).toBe(false);
    expect(isQuickChipStatus({ quick: undefined, status: undefined })).toBe(false);
  });
});
