import { describe, expect, it } from "vitest";
import { missingCountText } from "./missing-count-text";

describe("missingCountText", () => {
  it("does not say an answer is missing: a filled but unchecked name is counted too", () => {
    expect(missingCountText(1)).toBe("1 question needs your attention.");
    expect(missingCountText(2)).toBe("2 questions need your attention.");
  });
});
