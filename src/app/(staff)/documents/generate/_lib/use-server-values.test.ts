import { beforeEach, describe, expect, it, vi } from "vitest";

// React's state and effects by hand, with the cleanup of an effect whose input changed.
const react = vi.hoisted(() => ({ slot: undefined as unknown, deps: null as unknown[] | null, stop: undefined as undefined | (() => void) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: () => [react.slot ?? null, (value: unknown) => (react.slot = value)],
  useEffect: (effect: () => undefined | (() => void), deps: unknown[]) => {
    if (react.deps?.every((one, index) => one === deps[index])) return;
    react.stop?.();
    react.deps = deps;
    react.stop = effect();
  },
}));

import { useServerValues } from "./use-server-values";

type Values = Record<string, string>;
const waiting = new Map<string, (values: Values) => void>();
const load = vi.fn(({ id }: { id: string }) => new Promise<{ ok: true; values: Values }>((done) => waiting.set(id, (values) => done({ ok: true, values }))));
const useShown = (id: string, again = 0) => useServerValues({ input: { id }, waiting: false, load, none: {}, failed: "", again });
const answer = async (id: string) => {
  waiting.get(id)!({ [id]: "ZZ " + id });
  await vi.advanceTimersByTimeAsync(0);
};

describe("useServerValues", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(react, { slot: undefined, deps: null, stop: undefined });
    load.mockClear();
  });

  it("never shows an answer that arrives late for what was chosen before", async () => {
    useShown("a");
    await vi.advanceTimersByTimeAsync(300);
    useShown("b");
    await vi.advanceTimersByTimeAsync(300);
    await answer("a");
    expect(useShown("b")).toEqual({ values: {}, loading: true, error: null });
    await answer("b");
    expect(useShown("b")).toEqual({ values: { b: "ZZ b" }, loading: false, error: null });
    // The other way round: the earlier company's answer comes last.
    useShown("c");
    await vi.advanceTimersByTimeAsync(300);
    useShown("d");
    await vi.advanceTimersByTimeAsync(300);
    await answer("d");
    await answer("c");
    expect(useShown("d")).toEqual({ values: { d: "ZZ d" }, loading: false, error: null });
  });

  it("asks once for the same, and once more when told to read again", async () => {
    useShown("a");
    await vi.advanceTimersByTimeAsync(300);
    await answer("a");
    useShown("a");
    await vi.advanceTimersByTimeAsync(300);
    expect(load).toHaveBeenCalledTimes(1);
    expect(useShown("a", 1).loading).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
