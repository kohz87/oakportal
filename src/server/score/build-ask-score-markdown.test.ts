import { describe, expect, it } from "vitest";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { buildAskScoreMarkdown } from "./build-ask-score-markdown";

const row = {
  id: "q1",
  question: "What is due?",
  answer: "Two filings.",
  createdAt: new Date("2026-12-01T03:34:48Z"),
  answeredAt: new Date("2026-12-01T03:35:10Z"),
  status: "SENT",
  notSent: false,
} as unknown as AskScoreHistoryRow;

describe("buildAskScoreMarkdown", () => {
  it("starts with the first question when nothing was searched", () => {
    expect(buildAskScoreMarkdown([row]).startsWith("## 1 Dec 2026, 11:34 — What is due?")).toBe(true);
  });
  it("says on the first line that a searched export is filtered, even when nothing matched", () => {
    expect(buildAskScoreMarkdown([row], false, true).startsWith("_Filtered:")).toBe(true);
    expect(buildAskScoreMarkdown([], false, true)).toBe("_Filtered: this file holds only the questions that matched a search, not everything you asked._\n\nNo questions.\n");
    expect(buildAskScoreMarkdown([], false, false)).toBe("No questions.\n");
  });
});
