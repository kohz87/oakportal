import { describe, expect, it } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { askScoreStatus } from "./ask-score-status";

const NOW = new Date("2026-11-30T03:15:00Z");
const MIN = 60_000;

function turn(minutesAgo: number, over: Partial<AskScoreTurn> = {}): AskScoreTurn {
  return { id: "q" + minutesAgo, question: "Q", answer: null, answeredAt: null, createdAt: new Date(NOW.getTime() - minutesAgo * MIN), status: "SENT", ...over };
}

describe("askScoreStatus", () => {
  it("says Thinking for an open question", () => {
    expect(askScoreStatus([turn(1)], 0, NOW, false)).toEqual({ kind: "thinking", text: "Thinking", animated: true });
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
