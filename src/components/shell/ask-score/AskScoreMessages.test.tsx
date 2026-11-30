import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { AskScoreMessages } from "./AskScoreMessages";

const NOW = new Date("2026-11-30T03:15:00Z");

function turn(id: string, question: string, answer: string | null): AskScoreTurn {
  return { id, question, answer, answeredAt: answer ? NOW : null, createdAt: NOW };
}

describe("AskScoreMessages", () => {
  it("shows the answer under an answered question, with who answered and when", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q1", "Which deadlines slipped?", "Two filings.\nBoth are due Friday.")]} scoreUrl={null} />);
    expect(html).toContain("Which deadlines slipped?");
    expect(html).toContain("Two filings.\nBoth are due Friday.");
    expect(html).toContain('class="ask-answer"');
    expect(html).toContain("Answered by Score · 30 Nov 2026, 11:15");
    expect(html).not.toContain("The answer will appear in Score");
  });

  it("keeps today's note on a question that has no answer yet", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q2", "Who owes us money?", null)]} scoreUrl={null} />);
    expect(html).toContain("The answer will appear in Score");
    expect(html).not.toContain("Answered by Score");
  });

  it("renders an answer as text, never as HTML", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q3", "Hi", '<img src=x onerror="alert(1)"><b>bold</b>')]} scoreUrl={null} />);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>bold</b>");
    expect(html).toContain("&lt;img src=x");
  });
});
