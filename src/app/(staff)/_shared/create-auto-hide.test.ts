import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutoHide } from "./create-auto-hide";

class FakeDocument extends EventTarget {
  hidden = false;
}

function setup() {
  const doc = new FakeDocument();
  const ticks: number[] = [];
  const onHide = vi.fn();
  const timer = createAutoHide({ seconds: 30, onTick: (s) => ticks.push(s), onHide, visibility: doc });
  return { doc, ticks, onHide, timer };
}

describe("createAutoHide", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("counts down and hides after 30 seconds", () => {
    const { ticks, onHide, timer } = setup();
    timer.start();
    expect(ticks).toEqual([30]);
    vi.advanceTimersByTime(29000);
    expect(ticks.at(-1)).toBe(1);
    expect(onHide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(onHide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("hides at once on hide() (Hide now) and not again afterwards", () => {
    const { onHide, timer } = setup();
    timer.start();
    vi.advanceTimersByTime(5000);
    timer.hide();
    expect(onHide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("hides when the tab is hidden", () => {
    const { doc, onHide, timer } = setup();
    timer.start();
    doc.hidden = true;
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("ignores a visibility change while the tab is still visible", () => {
    const { doc, onHide, timer } = setup();
    timer.start();
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(onHide).not.toHaveBeenCalled();
  });

  it("stops quietly on unmount, without calling onHide", () => {
    const { onHide, timer } = setup();
    timer.start();
    timer.stop();
    vi.advanceTimersByTime(60000);
    expect(onHide).not.toHaveBeenCalled();
  });

  it("hides at once when started while the tab is already hidden", () => {
    const { doc, onHide, timer } = setup();
    doc.hidden = true;
    timer.start();
    expect(onHide).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("works from a deadline: a late tick still hides on time and shows the real time left", () => {
    const { ticks, onHide, timer } = setup();
    timer.start();
    // The timer is throttled: one tick fires 10 seconds late.
    vi.setSystemTime(Date.now() + 10500);
    vi.advanceTimersByTime(1000);
    expect(ticks.at(-1)).toBe(19);
    vi.setSystemTime(Date.now() + 25000);
    vi.advanceTimersByTime(1000);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("restarts the 30 seconds when started again", () => {
    const { ticks, onHide, timer } = setup();
    timer.start();
    vi.advanceTimersByTime(20000);
    timer.start();
    expect(ticks.at(-1)).toBe(30);
    vi.advanceTimersByTime(29000);
    expect(onHide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(onHide).toHaveBeenCalledTimes(1);
  });
});
