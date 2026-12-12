import { afterEach, describe, expect, it, vi } from "vitest";
import { showProblemField } from "./show-problem-field";

describe("showProblemField", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("focuses and scrolls to the field, again as the page column grows, until the signer acts", () => {
    let grow = () => {};
    const observed: unknown[] = [];
    let connected = true;
    vi.stubGlobal("ResizeObserver", class {
      constructor(run: () => void) { grow = run; }
      observe(el: unknown) { observed.push(el); }
      disconnect() { connected = false; }
    });
    const window = new EventTarget();
    vi.stubGlobal("window", window);
    const target = { focus: vi.fn(), scrollIntoView: vi.fn() };
    const column = {};
    showProblemField(target as never, { parentElement: column } as never);
    expect(target.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(observed).toEqual([column]);
    grow();
    expect(target.scrollIntoView).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event("touchstart"));
    expect(connected).toBe(false);
  });
});
