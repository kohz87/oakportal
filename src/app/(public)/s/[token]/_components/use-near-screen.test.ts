import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNearScreen } from "./use-near-screen";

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
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

// The observer the hook creates, so a test can report an intersection and see whether it was disconnected.
const observers = vi.hoisted(() => ({ list: [] as { callback: (entries: { isIntersecting: boolean }[]) => void; disconnected: boolean }[] }));
class FakeObserver {
  disconnected = false;
  constructor(public callback: (entries: { isIntersecting: boolean }[]) => void) {
    observers.list.push(this);
  }
  observe() {}
  disconnect() {
    this.disconnected = true;
  }
}

function useHookOnce(ref: { current: unknown }, rootMargin: string) {
  hooks.next = 0;
  hooks.effects.length = 0;
  const near = useNearScreen(ref as never, rootMargin);
  const cleanups = hooks.effects.splice(0).map((effect) => effect());
  return { near, cleanups };
}

describe("useNearScreen", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    observers.list.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reports whether the element intersects, with the given margin", async () => {
    const ref = { current: {} };
    useHookOnce(ref, "100% 0px");
    const observer = observers.list[0]!;
    observer.callback([{ isIntersecting: true }]);
    const { near } = useHookOnce(ref, "100% 0px");
    expect(near).toBe(true);
  });

  it("disconnects when the component goes away", async () => {
    const { cleanups } = useHookOnce({ current: {} }, "100% 0px");
    (cleanups[0] as () => void)();
    expect(observers.list[0]!.disconnected).toBe(true);
  });

  it("stays true without IntersectionObserver", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const { near } = useHookOnce({ current: {} }, "100% 0px");
    expect(near).toBe(true);
  });
});
