import { describe, expect, it, vi } from "vitest";
import type { ScoreWorkState } from "@/lib/score/score-work-state";
import { ScoreWorkMemory } from "./score-work-memory";

const says = (state: ScoreWorkState | null) => vi.fn(async () => state);

describe("ScoreWorkMemory", () => {
  it.each(["queued", "working", "waiting", null] as const)("remembers %s for 30 seconds", async (state) => {
    let now = 0;
    const memory = new ScoreWorkMemory(() => now);
    const ask = says(state);
    await memory.recall("a", ask);
    now = 29_999;
    expect(await memory.recall("a", ask)).toBe(state);
    expect(ask).toHaveBeenCalledTimes(1);
    now = 30_000;
    await memory.recall("a", ask);
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it("remembers an ended job for good", async () => {
    let now = 0;
    const memory = new ScoreWorkMemory(() => now);
    const ask = says("ended");
    await memory.recall("a", ask);
    now = 1e12;
    expect(await memory.recall("a", ask)).toBe("ended");
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it("asks once for two pages at the same time, and takes a failure as no answer", async () => {
    const memory = new ScoreWorkMemory(() => 0);
    const ask = vi.fn(async (): Promise<ScoreWorkState | null> => Promise.reject(new Error("down")));
    expect(await Promise.all([memory.recall("a", ask), memory.recall("a", ask)])).toEqual([null, null]);
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it("holds only so many, the oldest going first", async () => {
    const memory = new ScoreWorkMemory(() => 0, 2);
    const first = says("ended");
    await memory.recall("a", first);
    await memory.recall("b", says("ended"));
    await memory.recall("c", says("ended"));
    expect(memory.size).toBe(2);
    await memory.recall("a", first);
    expect(first).toHaveBeenCalledTimes(2);
  });
  it("knows which jobs have ended, and remembers nothing of an ask that never reached Score", async () => {
    const memory = new ScoreWorkMemory(() => 0);
    await memory.recall("over", says("ended"));
    await memory.recall("busy", says("working"));
    expect(["over", "busy", "other"].map((key) => memory.hasEnded(key))).toEqual([true, false, false]);
    const late = async () => undefined;
    // Whoever shares the question learns that it was not asked.
    expect(await Promise.all([memory.recall("late", late), memory.recall("late", late)])).toEqual([undefined, undefined]);
    expect(await memory.recall("late", says("queued"))).toBe("queued");
  });
});
