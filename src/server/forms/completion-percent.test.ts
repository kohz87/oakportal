import { describe, expect, it } from "vitest";
import { completionPercent } from "./completion-percent";

describe("completionPercent", () => {
  it("is null with nothing to measure", () => {
    expect(completionPercent(0, 0)).toBeNull();
  });
  it("rounds finished over finished plus drafts", () => {
    expect(completionPercent(2, 1)).toBe(67);
    expect(completionPercent(5, 0)).toBe(100);
    expect(completionPercent(0, 3)).toBe(0);
  });
});
