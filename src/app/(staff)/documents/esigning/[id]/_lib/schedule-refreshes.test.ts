import { afterEach, describe, expect, it, vi } from "vitest";
import { scheduleRefreshes } from "./schedule-refreshes";

afterEach(() => {
  vi.useRealTimers();
});

describe("scheduleRefreshes", () => {
  it("refreshes once after each delay, then stops once", () => {
    vi.useFakeTimers();
    const refresh = vi.fn();
    const onStop = vi.fn();
    scheduleRefreshes(refresh, [1000, 2000], onStop);
    vi.advanceTimersByTime(999);
    expect(refresh).toHaveBeenCalledTimes(0);
    vi.advanceTimersByTime(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1999);
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(onStop).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60000);
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("stops the rest when cancelled, without saying the polling ran out", () => {
    vi.useFakeTimers();
    const refresh = vi.fn();
    const onStop = vi.fn();
    const cancel = scheduleRefreshes(refresh, [1000, 2000], onStop);
    vi.advanceTimersByTime(1000);
    cancel();
    cancel();
    vi.advanceTimersByTime(60000);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onStop).not.toHaveBeenCalled();
  });
});
