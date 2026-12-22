import { afterEach, describe, expect, it, vi } from "vitest";
import { useFocusHeadingAfterBack } from "./use-focus-heading-after-back";

// The hook is called as a plain function; each call stands for one render, its effect running at once.
const refs = vi.hoisted(() => ({ kept: [] as { current: unknown }[], at: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (value: unknown = null) => (refs.kept[refs.at++] ??= { current: value }),
  useEffect: (effect: () => void) => effect(),
}));

const heading = { focus: vi.fn(), setAttribute: vi.fn() };
const area = { querySelector: () => heading };
const useRender = (step: number, busy = false) => {
  refs.at = 0;
  const hook = useFocusHeadingAfterBack(step, busy);
  hook.areaRef.current = area as never;
  return hook;
};

afterEach(() => {
  refs.kept = [];
  heading.focus.mockClear();
  vi.unstubAllGlobals();
});

describe("useFocusHeadingAfterBack", () => {
  it("focuses the step's heading once the step before is on screen and the Back button is gone", () => {
    vi.stubGlobal("document", { activeElement: null, body: {} });
    useRender(2).wentBack();
    useRender(2, true);
    expect(heading.focus).not.toHaveBeenCalled();
    useRender(1);
    expect(heading.setAttribute).toHaveBeenCalledWith("tabindex", "-1");
    expect(heading.focus).toHaveBeenCalledOnce();
  });

  it("waits while the step is still saving", () => {
    vi.stubGlobal("document", { activeElement: null, body: {} });
    useRender(3).wentBack();
    useRender(2, true);
    expect(heading.focus).not.toHaveBeenCalled();
    useRender(2);
    expect(heading.focus).toHaveBeenCalledOnce();
  });

  it("leaves focus on a Back button that stays", () => {
    vi.stubGlobal("document", { activeElement: { hasAttribute: () => false }, body: {} });
    useRender(3).wentBack();
    useRender(2);
    expect(heading.focus).not.toHaveBeenCalled();
  });

  it("focuses the next step's heading after Next, and not while the step stays", () => {
    vi.stubGlobal("document", { activeElement: null, body: {} });
    useRender(1).wentNext();
    useRender(1, true);
    useRender(1);
    expect(heading.focus).not.toHaveBeenCalled();
    useRender(2);
    expect(heading.focus).toHaveBeenCalledOnce();
  });

  it("prefers the heading asked for when the step has it", () => {
    vi.stubGlobal("document", { activeElement: null, body: {} });
    const main = { focus: vi.fn(), setAttribute: vi.fn() };
    const both = { querySelector: (selector: string) => (selector === "#main-card h2" ? main : heading) };
    const useMainRender = (step: number) => {
      refs.at = 0;
      const hook = useFocusHeadingAfterBack(step, false, "#main-card h2");
      hook.areaRef.current = both as never;
      return hook;
    };
    useMainRender(2).wentBack();
    useMainRender(1);
    expect(main.focus).toHaveBeenCalledOnce();
    expect(heading.focus).not.toHaveBeenCalled();
  });

  it("moves nothing when the step changes on its own (a kept batch coming back)", () => {
    vi.stubGlobal("document", { activeElement: null, body: {} });
    useRender(3);
    useRender(2);
    expect(heading.focus).not.toHaveBeenCalled();
  });
});
