import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { scheduleAskScorePoll } from "./schedule-ask-score-poll";

const NOW = new Date("2026-11-30T03:15:00Z");
const open: AskScoreTurn[] = [{ id: "q", question: "Q", answer: null, answeredAt: null, createdAt: new Date(NOW.getTime() - 1_000), status: "SENT", delivery: null, sendingAt: null, failureReason: null }];

function target() {
  const listeners = new Set<() => void>();
  const names: string[] = [];
  return {
    listeners,
    names,
    addEventListener: (name: string, fn: () => void) => {
      names.push(name);
      listeners.add(fn);
    },
    removeEventListener: (name: string, fn: () => void) => {
      names.push(name);
      listeners.delete(fn);
    },
  } as unknown as Pick<EventTarget, "addEventListener" | "removeEventListener"> & { listeners: Set<() => void>; names: string[] };
}

const plan = (over: Partial<Parameters<typeof scheduleAskScorePoll>[0]> & { load: () => void; target: ReturnType<typeof target> }) =>
  scheduleAskScorePoll({ turns: open, failures: 0, now: () => NOW, watchedMs: () => 0, isHidden: () => false, ...over });

describe("scheduleAskScorePoll", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("loads once after the delay and never when nothing qualifies", () => {
    const load = vi.fn();
    plan({ turns: [], load, target: target() });
    vi.advanceTimersByTime(60_000);
    expect(load).not.toHaveBeenCalled();
    plan({ load, target: target() });
    vi.advanceTimersByTime(3_999);
    expect(load).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("uses the backoff after a failed load, and plans nothing once the watch is over", () => {
    const load = vi.fn();
    plan({ failures: 2, load, target: target() });
    vi.advanceTimersByTime(7_999);
    expect(load).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(load).toHaveBeenCalledTimes(1);
    plan({ watchedMs: () => 15 * 60_000, load, target: target() });
    vi.advanceTimersByTime(60_000);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not load while the tab is hidden, and loads when it shows again", () => {
    const load = vi.fn();
    const doc = target();
    let hidden = true;
    plan({ isHidden: () => hidden, load, target: doc });
    vi.advanceTimersByTime(60_000);
    expect(load).not.toHaveBeenCalled();
    expect(doc.names).toEqual(["visibilitychange"]);
    for (const fn of [...doc.listeners]) fn();
    expect(load).not.toHaveBeenCalled();
    hidden = false;
    for (const fn of [...doc.listeners]) fn();
    expect(load).toHaveBeenCalledTimes(1);
    expect(doc.listeners.size).toBe(0);
    expect(doc.names).toEqual(["visibilitychange", "visibilitychange"]);
  });

  it("cancel before the delay stops the load (the timer is cleared)", () => {
    const load = vi.fn();
    const cancel = plan({ load, target: target() });
    vi.advanceTimersByTime(3_000);
    cancel();
    vi.advanceTimersByTime(60_000);
    expect(load).not.toHaveBeenCalled();
  });

  it("cancel after the timer fired on a hidden tab removes the listener", () => {
    const load = vi.fn();
    const doc = target();
    const cancel = plan({ isHidden: () => true, load, target: doc });
    vi.advanceTimersByTime(5_000);
    expect(doc.listeners.size).toBe(1);
    cancel();
    expect(doc.listeners.size).toBe(0);
    vi.advanceTimersByTime(60_000);
    expect(load).not.toHaveBeenCalled();
  });
});
