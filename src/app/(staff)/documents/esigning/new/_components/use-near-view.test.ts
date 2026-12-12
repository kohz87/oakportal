import { beforeEach, describe, expect, it, vi } from "vitest";
import { useNearView } from "./use-near-view";

const h = vi.hoisted(() => ({ setter: vi.fn(), observerCallback: null as null | ((entries: unknown[]) => void), disconnected: false }));

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, h.setter],
  useEffect: (effect: () => void) => effect(),
}));

class FakeObserver {
  constructor(callback: (entries: unknown[]) => void) {
    h.observerCallback = callback;
  }
  observe() {}
  disconnect() {
    h.disconnected = true;
  }
}

describe("useNearView", () => {
  beforeEach(() => {
    h.setter.mockClear();
    h.observerCallback = null;
    h.disconnected = false;
    vi.stubGlobal("IntersectionObserver", FakeObserver);
  });

  it("stays false while the element is out of view", () => {
    useNearView({ current: {} as Element });
    h.observerCallback!([{ isIntersecting: false }]);
    expect(h.setter).not.toHaveBeenCalled();
    expect(h.disconnected).toBe(false);
  });

  it("turns true once the element comes near, then stops watching", () => {
    useNearView({ current: {} as Element });
    h.observerCallback!([{ isIntersecting: true }]);
    expect(h.setter).toHaveBeenCalledWith(true);
    expect(h.disconnected).toBe(true);
  });
});
