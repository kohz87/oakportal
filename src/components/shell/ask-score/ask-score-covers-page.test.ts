import { afterEach, describe, expect, it, vi } from "vitest";
import { askScoreCoversPage } from "./ask-score-covers-page";
import { ASK_SCORE_DOCK_MIN_WIDTH } from "./ask-score-layout";

const setup = (stored: string | null, width: number) => {
  vi.stubGlobal("sessionStorage", { getItem: () => stored });
  vi.stubGlobal("window", { matchMedia: (query: string) => ({ matches: width <= Number(/(\d+)px/.exec(query)?.[1]) }) });
};
afterEach(() => vi.unstubAllGlobals());

describe("askScoreCoversPage", () => {
  it("is true when maximised, even on a wide screen", () => {
    setup("1", 2400);
    expect(askScoreCoversPage()).toBe(true);
  });
  it("is true when there is too little room to dock", () => {
    setup(null, ASK_SCORE_DOCK_MIN_WIDTH - 1);
    expect(askScoreCoversPage()).toBe(true);
  });
  it("is false when docked beside the page", () => {
    setup(null, ASK_SCORE_DOCK_MIN_WIDTH);
    expect(askScoreCoversPage()).toBe(false);
  });
  it("falls back to the width when storage is blocked", () => {
    vi.stubGlobal("sessionStorage", { getItem: () => { throw new Error("blocked"); } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    expect(askScoreCoversPage()).toBe(true);
  });
});
