import { describe, expect, it } from "vitest";
import { askScoreReloadOnReveal } from "./ask-score-reload-on-reveal";

describe("askScoreReloadOnReveal", () => {
  it("reloads when the window comes back from minimised", () => {
    expect(askScoreReloadOnReveal(true, false)).toBe(true);
  });
  it("does not reload on the first showing, while shown, or when it hides", () => {
    expect(askScoreReloadOnReveal(false, false)).toBe(false);
    expect(askScoreReloadOnReveal(false, true)).toBe(false);
    expect(askScoreReloadOnReveal(true, true)).toBe(false);
  });
});
