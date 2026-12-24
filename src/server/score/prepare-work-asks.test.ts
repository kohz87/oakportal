import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { scoreWorkSlots } from "./call-slots";
import { prepareWorkAsks } from "./prepare-work-asks";

const world = vi.hoisted(() => ({ asked: 0 }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ scoreTrigger: { findMany: async () => [{ kind: "HAND_COMPANY", triggerUrl: "http://127.0.0.1:8740/hooks/t", secretEncrypted: "s" }] } }) }));
vi.mock("@/lib/crypto/decrypt-text", () => ({ decryptText: () => "open" }));
vi.mock("@/lib/score/ask-work-state", () => ({
  SCORE_WORK_TIMEOUT_MS: 2_000,
  askWorkState: async ({ workId }: { workId: string }) => {
    world.asked += 1;
    return workId.startsWith("none") ? null : "working";
  },
}));

const ctx = { actor: "person", userId: "u1", workspaceId: "w1" } as unknown as Ctx;
const job = (jobId: string) => ({ id: "l_" + jobId, kind: "HAND_COMPANY", jobId, queueId: null, answered: false });
const fill = () => Promise.all(Array.from({ length: 10 }, () => scoreWorkSlots.take(Infinity)));
const empty = () => Array.from({ length: 10 }, () => scoreWorkSlots.release());

beforeEach(() => {
  vi.useFakeTimers();
  world.asked = 0;
});
afterEach(() => vi.useRealTimers());

describe("two pages that ask about one job while all places are taken", () => {
  it("lets the second ask itself when the first ran out of time before Score was asked", async () => {
    await fill();
    const first = prepareWorkAsks(ctx)(job("shared"));
    await vi.advanceTimersByTimeAsync(1_000);
    const second = prepareWorkAsks(ctx)(job("shared"));
    await vi.advanceTimersByTimeAsync(1_000);
    // Not silent: Score was never asked.
    expect(await first).toEqual({ state: null, silent: false });
    expect(world.asked).toBe(0);
    empty();
    await vi.advanceTimersByTimeAsync(10);
    expect(await second).toEqual({ state: "working", silent: false });
    expect(world.asked).toBe(1);
  });
  it("calls Score silent only when it was asked and gave nothing", async () => {
    expect(await prepareWorkAsks(ctx)(job("none_1"))).toEqual({ state: null, silent: true });
  });
});
