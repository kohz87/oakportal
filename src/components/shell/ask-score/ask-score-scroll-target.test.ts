import { describe, expect, it } from "vitest";
import { askScoreScrollTarget } from "./ask-score-scroll-target";

describe("askScoreScrollTarget", () => {
  it("puts the question just under the top of the area", () => {
    expect(askScoreScrollTarget(100, 700, 0)).toBe(592);
  });
  it("accounts for what is already scrolled", () => {
    expect(askScoreScrollTarget(100, 300, 400)).toBe(592);
  });
  it("never goes negative", () => {
    expect(askScoreScrollTarget(100, 104, 0)).toBe(0);
  });
});
