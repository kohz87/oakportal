import { afterEach, describe, expect, it, vi } from "vitest";
import { NAME_CHECK_WAIT_MS, requestNameCheck } from "./request-name-check";

describe("requestNameCheck, when the answer is slow", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("gives up after the wait, so a person is never left on 'Checking...'", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | null | undefined;
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => ((signal = init.signal), new Promise<Response>(() => {}))));
    const asked = requestNameCheck("/f/x/name-check", "company_name", "ZZUXTEST");
    await vi.advanceTimersByTimeAsync(NAME_CHECK_WAIT_MS);
    expect(await asked).toMatchObject({ assessment: "UNAVAILABLE", reasonCodes: ["CHECK_TIMED_OUT"] });
    expect(signal?.aborted).toBe(true);
  });

  it("hands on the server's proof of the check", async () => {
    const answer = { assessment: "AVAILABLE", available: true, checkedAt: "2026-12-22T00:00:00.000Z", dataAsOf: null, records: [], reasonCodes: [], proof: "123.abc" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(answer))));
    expect((await requestNameCheck("/f/x/name-check", "company_name", "ZZUXTEST")).proof).toBe("123.abc");
  });
});
