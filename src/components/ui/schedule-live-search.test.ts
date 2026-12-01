import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleLiveSearch } from "./schedule-live-search";

describe("scheduleLiveSearch", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("waits for the pause before applying typed text", () => {
    const apply = vi.fn();
    scheduleLiveSearch("acme", 300, apply);
    vi.advanceTimersByTime(299);
    expect(apply).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(apply).toHaveBeenCalledWith("acme");
  });

  it("applies a cleared box at once", () => {
    const apply = vi.fn();
    scheduleLiveSearch("", 300, apply);
    expect(apply).toHaveBeenCalledWith("");
  });

  it("never applies after being cancelled", () => {
    const apply = vi.fn();
    scheduleLiveSearch("acme", 300, apply)();
    vi.advanceTimersByTime(1000);
    expect(apply).not.toHaveBeenCalled();
  });
});
