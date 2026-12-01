import { describe, expect, it } from "vitest";
import { askScoreSendFailed } from "./ask-score-send-failed";

const NOW = new Date("2026-11-30T03:15:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;

describe("askScoreSendFailed", () => {
  it("is true for a question marked failed", () => {
    expect(askScoreSendFailed({ answer: null, delivery: "failed", sendingAt: null, createdAt: ago(1_000) }, NOW)).toBe(true);
  });

  it("is false while the send can still be running, and true once a minute has passed", () => {
    expect(askScoreSendFailed({ answer: null, delivery: "sending", sendingAt: null, createdAt: ago(59_000) }, NOW)).toBe(false);
    expect(askScoreSendFailed({ answer: null, delivery: "sending", sendingAt: null, createdAt: ago(60_000) }, NOW)).toBe(true);
  });

  it("counts a Retry of a question asked five minutes ago from the Retry, not from when it was asked", () => {
    const retried = { answer: null, delivery: "sending" as const, sendingAt: ago(5_000), createdAt: ago(5 * MIN) };
    expect(askScoreSendFailed(retried, NOW)).toBe(false);
    expect(askScoreSendFailed({ ...retried, sendingAt: ago(61_000) }, NOW)).toBe(true);
  });

  it("is false for a question Score took, and for one it answered", () => {
    expect(askScoreSendFailed({ answer: null, delivery: null, sendingAt: null, createdAt: ago(10 * MIN) }, NOW)).toBe(false);
    expect(askScoreSendFailed({ answer: "Done", delivery: "failed", sendingAt: null, createdAt: ago(1_000) }, NOW)).toBe(false);
  });
});
