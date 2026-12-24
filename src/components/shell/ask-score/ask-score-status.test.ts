import { describe, expect, it } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { askScoreStatus } from "./ask-score-status";

const NOW = new Date("2026-11-30T03:15:00Z");
const MIN = 60_000;

function turn(minutesAgo: number, over: Partial<AskScoreTurn> = {}): AskScoreTurn {
  return { id: "q" + minutesAgo, question: "Q", answer: null, answeredAt: null, createdAt: new Date(NOW.getTime() - minutesAgo * MIN), status: "SENT", delivery: null, sendingAt: null, failureReason: null, ...over };
}

describe("askScoreStatus", () => {
  it("says Sending while the call to Score is in flight", () => {
    expect(askScoreStatus([turn(0.2, { delivery: "sending" })], 0, NOW, false)).toEqual({ kind: "sending", text: "Sending", animated: true });
  });

  it("says the question was not sent, whether it is marked failed or has been sending for over a minute", () => {
    const failed = askScoreStatus([turn(0.2, { delivery: "failed" })], 0, NOW, false);
    expect(failed).toEqual({ kind: "failed", text: "Couldn't send this question to Score.", animated: false, reason: null });
    const why = askScoreStatus([turn(0.2, { delivery: "failed", failureReason: "Score did not answer in time." })], 0, NOW, false);
    expect(why).toMatchObject({ kind: "failed", reason: "Score did not answer in time." });
    // Sent again by Retry: a question asked five minutes ago is "sending", not failed, until the new send is a minute old.
    expect(askScoreStatus([turn(5, { delivery: "sending", sendingAt: new Date(NOW.getTime() - 5_000) })], 0, NOW, false).kind).toBe("sending");
    expect(askScoreStatus([turn(2, { delivery: "sending" })], 0, NOW, false).kind).toBe("failed");
    // The window stopping its reloads changes nothing about a question that was never sent.
    expect(askScoreStatus([turn(0.2, { delivery: "failed" })], 0, NOW, true).kind).toBe("failed");
  });

  it("says Thinking for an open question", () => {
    expect(askScoreStatus([turn(1)], 0, NOW, false)).toEqual({ kind: "thinking", text: "Thinking", animated: true });
  });

  it("says that Score waits for a person, with no dots, until the window stops reloading", () => {
    const waiting = { kind: "waiting", text: "Waiting for a person in Score", animated: false };
    expect(askScoreStatus([turn(1, { held: "waiting" })], 0, NOW, false)).toEqual(waiting);
    expect(askScoreStatus([turn(20, { held: "waiting" })], 0, NOW, false)).toEqual(waiting);
    expect(askScoreStatus([turn(1, { held: "waiting" })], 0, NOW, true).kind).toBe("stale");
    expect(askScoreStatus([turn(0.2, { held: "waiting", delivery: "sending" })], 0, NOW, false).kind).toBe("sending");
  });

  it("says queued when Score itself says so, also behind a question that is no longer recent", () => {
    expect(askScoreStatus([turn(20), turn(1, { held: "queued" })], 1, NOW, false).kind).toBe("queued");
  });

  it("says queued only for a QUEUED question while an older one is still open", () => {
    const turns = [turn(5), turn(1, { status: "QUEUED" })];
    expect(askScoreStatus(turns, 1, NOW, false).kind).toBe("queued");
    expect(askScoreStatus(turns, 1, NOW, false).text).toBe("Queued behind an earlier question in Score");
    // The older one is the first in line, whatever its own status says.
    expect(askScoreStatus([turn(5, { status: "QUEUED" }), turn(1)], 0, NOW, false).kind).toBe("thinking");
  });

  it("says Thinking once every older question is answered, or past 15 minutes", () => {
    expect(askScoreStatus([turn(5, { answer: "Done" }), turn(1, { status: "QUEUED" })], 1, NOW, false).kind).toBe("thinking");
    expect(askScoreStatus([turn(20), turn(1, { status: "QUEUED" })], 1, NOW, false).kind).toBe("thinking");
  });

  it("does not call a question queued just because a younger one is open", () => {
    expect(askScoreStatus([turn(5, { status: "QUEUED" }), turn(1)], 0, NOW, false).kind).toBe("thinking");
  });

  it("says Still open in Score from 15 minutes on, with no dots, even for a QUEUED question", () => {
    const stale = askScoreStatus([turn(2), turn(15, { status: "QUEUED" })], 1, NOW, false);
    expect(stale).toEqual({ kind: "stale", text: "Still open in Score", animated: false });
    expect(askScoreStatus([turn(14.9)], 0, NOW, false).kind).toBe("thinking");
  });

  it("says Still open in Score for a young open question once polling has stopped, never Thinking or Queued", () => {
    const stopped = { kind: "stale", text: "Still open in Score", animated: false };
    expect(askScoreStatus([turn(10)], 0, NOW, true)).toEqual(stopped);
    expect(askScoreStatus([turn(12), turn(1, { status: "QUEUED" })], 1, NOW, true)).toEqual(stopped);
  });
});
