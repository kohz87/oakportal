import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { AskScoreMessages } from "./AskScoreMessages";

const NOW = new Date("2026-11-30T03:15:00Z");

function turn(id: string, question: string, answer: string | null, over: Partial<AskScoreTurn> = {}): AskScoreTurn {
  return { id, question, answer, answeredAt: answer ? NOW : null, createdAt: NOW, status: "SENT", delivery: null, sendingAt: null, failureReason: null, ...over };
}

describe("AskScoreMessages", () => {
  it("shows the answer under an answered question, with who answered and when", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q1", "Which deadlines slipped?", "Two filings.\nBoth are due Friday.")]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(html).toContain("Which deadlines slipped?");
    expect(html).toContain("Two filings.<br/>Both are due Friday.");
    expect(html).toContain('class="ask-answer md"');
    expect(html).toContain("Answered by Score · 30 Nov 2026, 11:15");
    expect(html).not.toContain("The answer will appear in Score");
  });

  it("shows Thinking with dots on a started question", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q2", "Who owes us money?", null)]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(html).toContain("<span>Thinking</span>");
    expect(html).toContain('class="ask-dots"');
    expect(html).not.toContain("The answer will appear in Score");
    expect(html).not.toContain("Answered by Score");
  });

  it("says that Score waits for a person, without dots, and links to Score", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q2", "Who owes us money?", null, { held: "waiting" })]} scoreUrl="https://score.example.com" now={NOW} watchOver={false} />);
    expect(html).toContain("<span>Waiting for a person in Score</span>");
    expect(html).not.toContain("ask-dots");
    expect(html).toContain('href="https://score.example.com"');
  });

  it("keeps one polite live region per question, hides the visible status line from screen readers, and never repeats it", () => {
    const open = renderToStaticMarkup(<AskScoreMessages turns={[turn("q2", "Who owes us money?", null)]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(open).toContain('<span class="sr-only" role="status" aria-live="polite">Thinking</span>');
    expect(open).toContain('<p class="ask-status" aria-hidden="true">');
    // Same element, same place, new text: that change is what a screen reader announces.
    const done = renderToStaticMarkup(<AskScoreMessages turns={[turn("q2", "Who owes us money?", "Kopi Lane.")]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(done).toContain('<span class="sr-only" role="status" aria-live="polite">Answered: Who owes us money?</span>');
    expect(done.indexOf("sr-only")).toBe(open.indexOf("sr-only"));
    expect(done.match(/aria-live/g)).toHaveLength(1);
  });

  it("says a queued question is queued only while an older one is open", () => {
    const queued = turn("q4", "And overdue ones?", null, { status: "QUEUED" });
    const behind = renderToStaticMarkup(<AskScoreMessages turns={[turn("q3", "First", null), queued]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(behind).toContain("Queued behind an earlier question in Score");
    const alone = renderToStaticMarkup(<AskScoreMessages turns={[turn("q3", "First", "Done."), queued]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(alone).not.toContain("Queued behind");
    expect(alone).toContain("Thinking");
  });

  it("after 15 minutes shows Still open in Score, no dots, and links to Score when the address is known", () => {
    const later = new Date(NOW.getTime() + 15 * 60_000);
    const open = [turn("q5", "Old question", null)];
    const linked = renderToStaticMarkup(<AskScoreMessages turns={open} scoreUrl="https://score.example.test" now={later} watchOver={false} />);
    expect(linked).toContain("Still open in Score");
    expect(linked).not.toContain("ask-dots");
    expect(linked).toContain('href="https://score.example.test"');
    const plain = renderToStaticMarkup(<AskScoreMessages turns={open} scoreUrl={null} now={later} watchOver={false} />);
    expect(plain).toContain("Still open in Score");
    expect(plain).not.toContain("href=");
  });

  it("names the answered question in the live region, using only its first 60 characters", () => {
    const long = "Which clients have an overdue invoice and an open annual return this quarter, please? " + "x".repeat(40);
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q7", long, "Two.")]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(html).toContain('aria-live="polite">Answered: ' + long.slice(0, 60) + "</span>");
    expect(html).not.toContain("Answered: " + long.slice(0, 61));
  });

  it("when polling has stopped, a young open question says Still open in Score with no dots, never Thinking", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q8", "Recent question", null)]} scoreUrl="https://score.example.test" now={NOW} watchOver={true} />);
    expect(html).toContain("Still open in Score");
    expect(html).not.toContain("Thinking");
    expect(html).not.toContain("ask-dots");
    expect(html).toContain('href="https://score.example.test"');
  });

  it("replaces the status line with the answer once it arrives", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q6", "Done?", "Yes.")]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(html).not.toContain("ask-status");
    expect(html).toContain("Yes.");
  });

  it("ships a reduced-motion rule that swaps the moving dots for a static ellipsis", () => {
    const css = readFileSync(fileURLToPath(new URL("../../../styles/score.css", import.meta.url)), "utf8");
    expect(css).toContain("@media (prefers-reduced-motion:reduce)");
    expect(css).toContain('.ask-dots::after{content:"…"}');
  });

  it("renders an answer as text, never as HTML", () => {
    const html = renderToStaticMarkup(<AskScoreMessages turns={[turn("q3", "Hi", '<img src=x onerror="alert(1)"><b>bold</b>')]} scoreUrl={null} now={NOW} watchOver={false} />);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>bold</b>");
    expect(html).toContain("&lt;img src=x");
  });

  it("shows Sending while the call to Score is in flight, and Retry with the question kept when it failed", () => {
    const sending = renderToStaticMarkup(<AskScoreMessages turns={[turn("q5", "Who owes us money?", null, { delivery: "sending" })]} scoreUrl={null} now={NOW} watchOver={false} onRetry={() => undefined} />);
    expect(sending).toContain("Sending");
    expect(sending).not.toContain("Retry");
    const failed = renderToStaticMarkup(<AskScoreMessages turns={[turn("q5", "Who owes us money?", null, { delivery: "failed", failureReason: "The saved Score secret can't be read. Enter it again in Setup › MCP." })]} scoreUrl={null} now={NOW} watchOver={false} onRetry={() => undefined} />);
    expect(failed).toContain("Who owes us money?");
    expect(failed).toContain("send this question to Score");
    expect(failed).toContain("Retry");
    expect(failed).toContain("Enter it again in Setup");
    expect(failed).not.toContain("Thinking");
  });
});