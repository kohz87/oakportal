import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startRenderNudge } from "./start-render-nudge";

function fakePage(hidden: boolean) {
  const page = Object.assign(new EventTarget(), { hidden });
  const show = (visible: boolean) => {
    page.hidden = !visible;
    page.dispatchEvent(new Event("visibilitychange"));
  };
  return { page, show };
}

describe("startRenderNudge", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("asks for a render twice a second, so a stalled screen is picked up again", () => {
    const render = vi.fn();
    const stop = startRenderNudge(render, fakePage(false).page);
    vi.advanceTimersByTime(499);
    expect(render).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1501);
    expect(render).toHaveBeenCalledTimes(4);
    stop();
  });

  it("runs no timer while the tab is hidden and carries on when it shows again", () => {
    const render = vi.fn();
    const { page, show } = fakePage(true);
    const stop = startRenderNudge(render, page);
    expect(vi.getTimerCount()).toBe(0);
    show(true);
    show(true);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(500);
    expect(render).toHaveBeenCalledTimes(1);
    show(false);
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  it("stops for good", () => {
    const render = vi.fn();
    const { page, show } = fakePage(false);
    startRenderNudge(render, page)();
    show(true);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(2000);
    expect(render).not.toHaveBeenCalled();
  });
});
