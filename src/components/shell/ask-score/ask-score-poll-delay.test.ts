import { describe, expect, it } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { askScorePollDelay } from "./ask-score-poll-delay";

const NOW = new Date("2026-11-30T03:15:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;

function turn(createdAt: Date, answer: string | null = null, delivery: AskScoreTurn["delivery"] = null, sendingAt: Date | null = null): Pick<AskScoreTurn, "answer" | "createdAt" | "delivery" | "sendingAt"> {
  return { answer, createdAt, delivery, sendingAt };
}
const delay = (turns: ReturnType<typeof turn>[], extra: { watchedMs?: number; failures?: number } = {}) =>
  askScorePollDelay({ turns, now: NOW, watchedMs: 0, failures: 0, ...extra });

describe("askScorePollDelay", () => {
  it("keeps polling a question Retry has just sent again, though it was asked long ago", () => {
    expect(delay([turn(ago(5 * MIN), null, "sending", ago(5_000))])).toBe(4_000);
    expect(delay([turn(ago(20 * MIN), null, null, ago(5_000))])).toBe(4_000);
  });

  it("keeps polling a question that is still sending, and stops for one that was not sent", () => {
    expect(delay([turn(ago(5_000), null, "sending")])).toBe(4_000);
    expect(delay([turn(ago(5_000), null, "failed")])).toBeNull();
    // Marked sending for over a minute: the send is over, so it counts as not sent.
    expect(delay([turn(ago(2 * MIN), null, "sending")])).toBeNull();
  });

  it("polls every 4 s for a question under 2 minutes old, then every 10 s", () => {
    expect(delay([turn(ago(5_000))])).toBe(4_000);
    expect(delay([turn(ago(119_000))])).toBe(4_000);
    expect(delay([turn(ago(120_000))])).toBe(10_000);
    expect(delay([turn(ago(14 * MIN))])).toBe(10_000);
  });

  it("stops when every question is answered or older than 15 minutes", () => {
    expect(delay([])).toBeNull();
    expect(delay([turn(ago(5_000), "Done")])).toBeNull();
    expect(delay([turn(ago(15 * MIN))])).toBeNull();
  });

  it("lets the youngest open question set the pace", () => {
    expect(delay([turn(ago(10 * MIN)), turn(ago(3_000))])).toBe(4_000);
  });

  it("stops after 15 minutes of watching even when the server says the question is young", () => {
    expect(delay([turn(ago(1_000))], { watchedMs: 15 * MIN - 1 })).toBe(4_000);
    expect(delay([turn(ago(1_000))], { watchedMs: 15 * MIN })).toBeNull();
  });

  it("backs off 4, 8, 16 and 30 s after failed loads and gives up on the fifth", () => {
    const open = [turn(ago(1_000))];
    expect([1, 2, 3, 4].map((failures) => delay(open, { failures }))).toEqual([4_000, 8_000, 16_000, 30_000]);
    expect(delay(open, { failures: 5 })).toBeNull();
    expect(delay(open, { failures: 9 })).toBeNull();
  });

  it("retries a failed load even when no question is open, but not past the 15 minute watch", () => {
    expect(delay([], { failures: 1 })).toBe(4_000);
    expect(delay([turn(ago(5_000), "Done")], { failures: 2 })).toBe(8_000);
    expect(delay([], { failures: 1, watchedMs: 15 * MIN })).toBeNull();
  });
});
