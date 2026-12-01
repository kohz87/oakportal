import { describe, expect, it } from "vitest";
import { ASK_SCORE_WINDOW_START, askScoreWindowReducer as step, type AskScoreWindowAction } from "./ask-score-window-state";

const run = (...actions: AskScoreWindowAction[]) => actions.reduce(step, ASK_SCORE_WINDOW_START);

describe("askScoreWindowReducer", () => {
  it("opens and mounts the window", () => {
    expect(run({ type: "open" })).toEqual({ mounted: true, open: true });
  });
  it("minimise hides the window but keeps it mounted, so the typed question stays", () => {
    expect(run({ type: "open" }, { type: "minimise" })).toEqual({ mounted: true, open: false });
  });
  it("close discards the window", () => {
    expect(run({ type: "open" }, { type: "close" })).toEqual(ASK_SCORE_WINDOW_START);
  });
  it("Ctrl J toggles between minimised and open without losing the window", () => {
    expect(run({ type: "open" }, { type: "toggle" }, { type: "toggle" })).toEqual({ mounted: true, open: true });
    expect(run({ type: "toggle" })).toEqual({ mounted: true, open: true });
  });
  it("a page change minimises a window that covers the page", () => {
    expect(run({ type: "open" }, { type: "navigate", covers: true })).toEqual({ mounted: true, open: false });
  });
  it("a page change leaves a docked window open", () => {
    expect(run({ type: "open" }, { type: "navigate", covers: false })).toEqual({ mounted: true, open: true });
  });
  it("minimise does not create a window", () => {
    expect(run({ type: "minimise" })).toEqual(ASK_SCORE_WINDOW_START);
  });
});
