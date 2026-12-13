import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SigningAnswers } from "../_lib/signing-model";
import { useDraftSave, type UseDraftSaveInput } from "./use-draft-save";

// The queue is replaced by a recorder, so this test sees only what the hook asks of it.
const queue = vi.hoisted(() => ({ atLeast: vi.fn(), change: vi.fn(), flush: vi.fn(async () => true), pause: vi.fn(), resume: vi.fn() }));
const made = vi.hoisted(() => ({ onState: (() => undefined) as (state: unknown) => void }));
vi.mock("../_lib/create-save-queue", () => ({
  createSaveQueue: (options: { onState(state: unknown): void }) => {
    made.onState = options.onState;
    return queue;
  },
}));

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = typeof initial === "function" ? (initial as () => unknown)() : initial;
    const set = (value: unknown) => {
      hooks.slots[index] = value;
    };
    return [hooks.slots[index], set];
  },
  useRef: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial };
    return hooks.slots[index];
  },
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const EMPTY: SigningAnswers = { fields: {}, signature: "", initials: "" };

// One render: refs persist between calls, and effects run at once.
function useDraftOnce(input: Omit<UseDraftSaveInput, "onProgress">) {
  hooks.next = 0;
  hooks.effects.length = 0;
  const result = useDraftSave({ ...input, onProgress: () => undefined });
  hooks.effects.splice(0).forEach((effect) => effect());
  return result;
}

const listeners = new Map<string, () => void>();
describe("useDraftSave", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    queue.change.mockClear();
    queue.flush.mockClear();
    listeners.clear();
    const target = {
      visibilityState: "visible",
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    vi.stubGlobal("document", target);
    vi.stubGlobal("window", target);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends what is unsaved when the page is hidden, and when the connection returns", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true });
    Object.assign(document, { visibilityState: "hidden" });
    listeners.get("visibilitychange")?.();
    expect(queue.flush).toHaveBeenCalledTimes(1);
    listeners.get("online")?.();
    expect(queue.flush).toHaveBeenCalledTimes(2);
  });

  it("sends nothing while not enabled, and reports idle", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: false });
    const changed = { ...EMPTY, fields: { f1: "typed" } };
    const result = useDraftOnce({ token: "made-up-token", answers: changed, saved: EMPTY, revision: 0, enabled: false });
    expect(queue.change).not.toHaveBeenCalled();
    expect(result.status).toBe("idle");
    expect(result.unsaved).toBe(true);
  });

  it("does not warn about unsaved answers on the staff preview", () => {
    const changed = { ...EMPTY, fields: { f1: "typed" } };
    useDraftOnce({ token: "made-up-token", answers: changed, saved: EMPTY, revision: 0, enabled: false, preview: true });
    expect(useDraftOnce({ token: "made-up-token", answers: changed, saved: EMPTY, revision: 0, enabled: false, preview: true }).unsaved).toBe(false);
  });

  it("passes a text change to the queue with the normal delay", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true });
    useDraftOnce({ token: "made-up-token", answers: { ...EMPTY, fields: { f1: "a" } }, saved: EMPTY, revision: 0, enabled: true });
    expect(queue.change).toHaveBeenLastCalledWith({ ...EMPTY, fields: { f1: "a" } }, false);
  });

  it("sends a signature change at once", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true });
    useDraftOnce({ token: "made-up-token", answers: { ...EMPTY, signature: "data:image/png;base64,AAAA" }, saved: EMPTY, revision: 0, enabled: true });
    expect(queue.change).toHaveBeenLastCalledWith({ ...EMPTY, signature: "data:image/png;base64,AAAA" }, true);
  });

  // A failed save may have landed, so an answer changed back still counts as unsaved until a save says otherwise.
  it("warns about leaving while a failed save is in doubt, even when the answer was changed back", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true });
    made.onState({ status: "failed", saved: EMPTY, revision: 1, doubtful: ["field-f1"] });
    expect(useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true }).unsaved).toBe(true);
    made.onState({ status: "saved", saved: EMPTY, revision: 2, doubtful: [] });
    expect(useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 0, enabled: true }).unsaved).toBe(false);
  });

  it("carries the count on from a restored copy that is ahead", () => {
    useDraftOnce({ token: "made-up-token", answers: EMPTY, saved: EMPTY, revision: 8, enabled: true });
    expect(queue.atLeast).toHaveBeenCalledWith(8);
  });

  it("answers a flush with failed on a failed draft load, without sending", async () => {
    const changed = { ...EMPTY, fields: { f1: "typed" } };
    const result = useDraftOnce({ token: "made-up-token", answers: changed, saved: EMPTY, revision: 0, enabled: false });
    expect(await result.flush()).toBe("failed");
    expect(queue.flush).not.toHaveBeenCalled();
  });
});
