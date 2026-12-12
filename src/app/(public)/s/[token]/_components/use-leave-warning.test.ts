import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLeaveWarning } from "./use-leave-warning";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial };
    return hooks.slots[index];
  },
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const listeners = new Map<string, (event: unknown) => void>();

// One render: the hook's ref is kept between calls; its effect registers the window listeners.
function useHookOnce(dirty: boolean) {
  hooks.next = 0;
  hooks.effects.length = 0;
  const allow = useLeaveWarning(dirty);
  hooks.effects.splice(0).forEach((effect) => effect());
  return allow;
}

// Fires beforeunload and reports whether the page asked to be warned about.
function leave(): { prevented: boolean } {
  const event = { prevented: false, returnValue: undefined as unknown, preventDefault() { this.prevented = true; } };
  listeners.get("beforeunload")?.(event);
  return { prevented: event.prevented };
}

describe("useLeaveWarning", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    listeners.clear();
    vi.stubGlobal("window", {
      addEventListener: (type: string, fn: (event: unknown) => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("warns before leaving while answers are unsaved", async () => {
    useHookOnce(true);
    expect(leave().prevented).toBe(true);
  });

  it("does not warn when nothing differs", async () => {
    useHookOnce(false);
    expect(leave().prevented).toBe(false);
  });

  it("does not warn after an intended post has been allowed, until the page is shown again", async () => {
    const allow = useHookOnce(true);
    allow();
    expect(leave().prevented).toBe(false);
    listeners.get("pageshow")?.({});
    expect(leave().prevented).toBe(true);
  });
});
