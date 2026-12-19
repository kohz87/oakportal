import { beforeEach, describe, expect, it, vi } from "vitest";

// Hook state and effects are kept between calls (see tests/helpers/mock-react-hooks). That helper runs effects that depend on
// their deps only when those changed, and does not keep the cleanup an effect returns, so cleanup is not checked here.
const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

import { useRefreshOnReturn } from "./use-refresh-on-return";

// A call of the hook as a component render would make it: the slots are reused between renders.
const useCall = (active: boolean, refresh: () => void) => {
  slots.next = 0;
  useRefreshOnReturn(active, refresh);
};

describe("useRefreshOnReturn", () => {
  let handlers: Array<() => void>;
  let visibilityState: string;

  beforeEach(() => {
    slots.values.length = 0;
    handlers = [];
    visibilityState = "hidden";
    vi.stubGlobal("document", {
      addEventListener: vi.fn((_type: string, handler: () => void) => handlers.push(handler)),
      removeEventListener: vi.fn((_type: string, handler: () => void) => {
        handlers = handlers.filter((item) => item !== handler);
      }),
      get visibilityState() {
        return visibilityState;
      },
    });
  });

  it("adds no listener while inactive", () => {
    useCall(false, vi.fn());
    expect(document.addEventListener).not.toHaveBeenCalled();
  });

  it("adds one visibility listener while active", () => {
    useCall(true, vi.fn());
    expect(document.addEventListener).toHaveBeenCalledTimes(1);
    expect(document.addEventListener).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
  });

  it("does not refresh when the tab is hidden", () => {
    const refresh = vi.fn();
    useCall(true, refresh);
    handlers[0]?.();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes every time the tab comes back, not only the first time", () => {
    const refresh = vi.fn();
    useCall(true, refresh);
    visibilityState = "visible";
    handlers[0]?.();
    visibilityState = "hidden";
    handlers[0]?.();
    visibilityState = "visible";
    handlers[0]?.();
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(handlers).toHaveLength(1);
  });

  it("does not add a second listener when re-rendered with a new refresh function", () => {
    const first = vi.fn();
    useCall(true, first);
    const second = vi.fn();
    useCall(true, second);
    expect(document.addEventListener).toHaveBeenCalledTimes(1);
    visibilityState = "visible";
    handlers[0]?.();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    useCall(true, second);
    expect(document.addEventListener).toHaveBeenCalledTimes(1);
  });
});
