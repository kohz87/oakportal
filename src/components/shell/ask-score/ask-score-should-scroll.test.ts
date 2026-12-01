import { describe, expect, it } from "vitest";
import { askScoreShouldScroll } from "./ask-score-should-scroll";

const base = { key: "b:answered", seen: "b:open", hidden: false, height: 400 };

describe("askScoreShouldScroll", () => {
  it("scrolls when the newest question changed", () => {
    expect(askScoreShouldScroll(base)).toBe(true);
  });
  it("does not scroll when nothing changed or there are no questions", () => {
    expect(askScoreShouldScroll({ ...base, seen: base.key })).toBe(false);
    expect(askScoreShouldScroll({ ...base, key: "" })).toBe(false);
  });
  it("waits while the window is minimised or has no height, so the change is not marked seen", () => {
    expect(askScoreShouldScroll({ ...base, hidden: true })).toBe(false);
    expect(askScoreShouldScroll({ ...base, height: 0 })).toBe(false);
  });
});
