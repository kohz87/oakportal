import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { saveQueue } from "./save-queue";

// A server that, like requireVersionUnchanged, refuses a save that does not carry its version. Each save takes its own time.
function server(start: number) {
  const state = { version: start, running: 0, together: 0 };
  const save = async (seen: number, outcome: "ok" | "refused" | "lost", wait: number) => {
    state.together = Math.max(state.together, ++state.running);
    for (let i = 0; i < wait; i++) await Promise.resolve();
    state.running--;
    if (outcome === "lost") throw new Error("offline");
    if (outcome === "refused") return { ok: false as const, conflict: false };
    if (seen !== state.version) return { ok: false as const, conflict: true };
    return { ok: true as const, version: ++state.version };
  };
  return { state, save };
}

describe("the saves of one page", () => {
  it("never conflict with each other, run in order, and one that fails holds up none", async () => {
    const step = fc.record({ outcome: fc.constantFrom("ok" as const, "refused" as const, "lost" as const), wait: fc.nat(6), gap: fc.nat(4) });
    await fc.assert(fc.asyncProperty(fc.integer({ min: 1, max: 50 }), fc.array(step, { maxLength: 8 }), async (start, steps) => {
      const { state, save } = server(start);
      const moves: number[] = [];
      const queue = saveQueue(start, (version) => moves.push(version));
      const order: number[] = [];
      const turns: Promise<unknown>[] = [];
      for (const [index, { outcome, wait, gap }] of steps.entries()) {
        turns.push(queue((seen) => (order.push(index), save(seen, outcome, wait)), (result) => (result.ok ? result.version : undefined)));
        for (let i = 0; i < gap; i++) await Promise.resolve();
      }
      const results = await Promise.allSettled(turns);
      expect(state.together).toBeLessThanOrEqual(1);
      expect(order).toEqual(steps.map((_, index) => index));
      for (const [index, result] of results.entries()) {
        const { outcome } = steps[index]!;
        expect(result.status).toBe(outcome === "lost" ? "rejected" : "fulfilled");
        if (result.status === "fulfilled") expect(result.value).toMatchObject(outcome === "ok" ? { ok: true } : { ok: false, conflict: false });
      }
      expect(moves).toEqual(moves.map((_, index) => start + index + 1));
      expect(state.version).toBe(start + moves.length);
    }), { numRuns: 300 });
  });

  it("somebody else's save is still told apart: the next save of this page is refused", async () => {
    const { save } = server(5);
    const queue = saveQueue(4, () => undefined);
    expect(await queue((seen) => save(seen, "ok", 1), (result) => (result.ok ? result.version : undefined))).toEqual({ ok: false, conflict: true });
  });
});
