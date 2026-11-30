import { describe, expect, it } from "vitest";
import { askScoreWatchOver } from "./ask-score-watch-over";

describe("askScoreWatchOver", () => {
  it("is over at 15 minutes of watching, and at the fifth failure in a row", () => {
    expect(askScoreWatchOver(15 * 60_000 - 1, 4)).toBe(false);
    expect(askScoreWatchOver(15 * 60_000, 0)).toBe(true);
    expect(askScoreWatchOver(0, 5)).toBe(true);
  });
});
