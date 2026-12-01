import { describe, expect, it } from "vitest";
import { completionPercent } from "./completion-percent";

describe("completionPercent", () => {
  it("is null with nothing to measure", () => {
    expect(completionPercent(0, 0)).toBeNull();
    expect(completionPercent(0, 0, 0)).toBeNull();
  });
  it("rounds finished over finished plus drafts when no one is known to have opened the link", () => {
    expect(completionPercent(2, 1)).toBe(67);
    expect(completionPercent(5, 0)).toBe(100);
    expect(completionPercent(0, 3)).toBe(0);
  });
  it("measures against everyone who opened the link when that is more", () => {
    expect(completionPercent(1, 0, 385)).toBe(0);
    expect(completionPercent(50, 10, 100)).toBe(50);
  });
  it("never goes over 100", () => {
    expect(completionPercent(3, 0, 1)).toBe(100);
  });
  it("counts people who opened the link even when nothing was finished", () => {
    expect(completionPercent(0, 0, 12)).toBe(0);
  });
});
