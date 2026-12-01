import { describe, expect, it } from "vitest";
import { askScoreLatestKey } from "./ask-score-latest-key";

describe("askScoreLatestKey", () => {
  it("is empty with no questions", () => {
    expect(askScoreLatestKey([])).toBe("");
  });
  it("changes when the newest question is answered", () => {
    expect(askScoreLatestKey([{ id: "a", answer: null }])).not.toBe(askScoreLatestKey([{ id: "a", answer: "Yes" }]));
  });
  it("changes when a question is added", () => {
    expect(askScoreLatestKey([{ id: "a", answer: "Yes" }])).not.toBe(askScoreLatestKey([{ id: "a", answer: "Yes" }, { id: "b", answer: null }]));
  });
  it("does not change on a reload that changes nothing", () => {
    expect(askScoreLatestKey([{ id: "a", answer: "Yes" }])).toBe(askScoreLatestKey([{ id: "a", answer: "Yes" }]));
  });
});
