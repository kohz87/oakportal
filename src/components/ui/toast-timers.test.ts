import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_ACTION_MS } from "./toast-hold";
import { createToastTimers } from "./toast-timers";

describe("createToastTimers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  it("keeps an action toast about 8 seconds, even when the pointer brushes over Open at 1 second", () => {
    const gone: number[] = [];
    const clock = createToastTimers((id) => gone.push(id));
    clock.start(1, TOAST_ACTION_MS);
    vi.advanceTimersByTime(1000);
    clock.hold(1, "enter");
    vi.advanceTimersByTime(300);
    clock.hold(1, "leave");
    vi.advanceTimersByTime(6600);
    expect(vi.getTimerCount()).toBe(1);
    expect(gone).toEqual([]);
    vi.advanceTimersByTime(99);
    expect(gone).toEqual([]);
    vi.advanceTimersByTime(101);
    expect(gone).toEqual([1]);
  });
  it("goes at 8 seconds when nobody touches it", () => {
    const gone: number[] = [];
    const clock = createToastTimers((id) => gone.push(id));
    clock.start(2, TOAST_ACTION_MS);
    vi.advanceTimersByTime(7900);
    expect(gone).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(gone).toEqual([2]);
  });
  it("stays while the pointer rests on Open, then goes a little after it leaves", () => {
    const gone: number[] = [];
    const clock = createToastTimers((id) => gone.push(id));
    clock.start(3, TOAST_ACTION_MS);
    vi.advanceTimersByTime(7000);
    clock.hold(3, "enter");
    vi.advanceTimersByTime(10000);
    expect(gone).toEqual([]);
    clock.hold(3, "leave");
    vi.advanceTimersByTime(3199);
    expect(gone).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(gone).toEqual([3]);
  });
  it("stops every countdown when the provider goes away", () => {
    const clock = createToastTimers(() => undefined);
    clock.start(4, 1000);
    clock.start(5, 2000);
    clock.stopAll();
    expect(vi.getTimerCount()).toBe(0);
  });
});
