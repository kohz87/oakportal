import { describe, expect, it } from "vitest";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { buildAskScoreCsv } from "./build-ask-score-csv";

const row = {
  id: "q1",
  question: "What is due?",
  answer: "**Two** filings:\n\n| Company | Fee |\n|---|---|\n| A | S$1.00 |",
  createdAt: new Date("2026-12-01T03:34:48Z"),
  answeredAt: new Date("2026-12-01T03:35:10Z"),
  status: "SENT",
  notSent: false,
} as unknown as AskScoreHistoryRow;

describe("buildAskScoreCsv", () => {
  it("uses plain headers, Singapore-time app dates, plain-text answers and a status word", () => {
    const lines = buildAskScoreCsv([row]).trimEnd().split("\r\n");
    expect(lines[0]).toBe('"Asked","Question","Answered","Answer","Status"');
    expect(lines[1]).toContain('"1 Dec 2026, 11:34","What is due?","1 Dec 2026, 11:35"');
    expect(lines[1]).not.toMatch(/\*\*|\|---|T0\d:|Z"/);
    expect(buildAskScoreCsv([row])).toContain("Company | Fee");
    expect(buildAskScoreCsv([row])).toContain('"Answered"');
  });
});
