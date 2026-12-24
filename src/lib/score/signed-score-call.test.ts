import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askWorkState } from "./ask-work-state";

const world = vi.hoisted(() => ({ lookupMs: 0 }));
vi.mock("./assert-score-host", () => ({
  assertScoreHost: async () => {
    await new Promise((resolve) => setTimeout(resolve, world.lookupMs));
    return "127.0.0.1";
  },
}));

const ask = (fetchImpl: typeof fetch) =>
  askWorkState({ triggerUrl: "http://127.0.0.1:8740/hooks/trg_zz", secret: "whsec_" + Buffer.from("0123456789abcdef".repeat(2)).toString("base64"), workId: "job_7", timeoutMs: 2_000, fetchImpl });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a slow address lookup", () => {
  it("sends nothing once the time is over", async () => {
    world.lookupMs = 5_000;
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('{"state":"working"}'));
    const answer = ask(fetchImpl);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await answer).toBeNull();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("leaves the call only what remains of the time", async () => {
    world.lookupMs = 1_500;
    const limit = vi.spyOn(AbortSignal, "timeout");
    const answer = ask(vi.fn<typeof fetch>(async () => new Response('{"state":"working"}')));
    await vi.advanceTimersByTimeAsync(1_500);
    expect(await answer).toBe("working");
    expect(limit).toHaveBeenCalledWith(500);
  });
});
