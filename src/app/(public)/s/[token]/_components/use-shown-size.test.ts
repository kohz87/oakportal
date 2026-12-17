import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useShownSize } from "./use-shown-size";

const hooks = vi.hoisted(() => ({ value: undefined as unknown, effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: () => [hooks.value, (next: unknown) => void (hooks.value = next)],
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const observed = vi.hoisted(() => ({ resize: (() => undefined) as () => void, disconnected: false }));
class FakeObserver {
  constructor(callback: () => void) {
    observed.resize = callback;
  }
  observe() {}
  disconnect() {
    observed.disconnected = true;
  }
}

function useHookOnce(ref: { current: unknown }) {
  hooks.effects.length = 0;
  const size = useShownSize(ref as never);
  const cleanups = hooks.effects.splice(0).map((effect) => effect());
  return { size, cleanups };
}

describe("useShownSize", () => {
  beforeEach(() => {
    hooks.value = undefined;
    observed.disconnected = false;
    vi.stubGlobal("ResizeObserver", FakeObserver);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("reports the element's size on screen, and nothing while it is hidden", () => {
    const element = { offsetWidth: 358, offsetHeight: 507 };
    const ref = { current: element };
    const { cleanups } = useHookOnce(ref);
    observed.resize();
    expect(hooks.value).toEqual({ width: 358, height: 507 });
    element.offsetWidth = 0;
    observed.resize();
    expect(hooks.value).toBeUndefined();
    (cleanups[0] as () => void)();
    expect(observed.disconnected).toBe(true);
  });

  it("stays unmeasured without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    expect(useHookOnce({ current: {} }).size).toBeUndefined();
  });
});
