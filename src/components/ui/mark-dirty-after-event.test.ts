import { afterEach, describe, expect, it, vi } from "vitest";
import { markDirtyAfterEvent } from "./mark-dirty-after-event";

describe("markDirtyAfterEvent", () => {
  afterEach(() => vi.useRealTimers());
  it("does not mark at once, so React reads the typed character first", () => {
    vi.useFakeTimers();
    const mark = vi.fn();
    markDirtyAfterEvent(mark);
    expect(mark).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(mark).toHaveBeenCalledTimes(1);
  });
});
