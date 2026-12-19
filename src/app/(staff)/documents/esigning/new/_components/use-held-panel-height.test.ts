import { beforeEach, describe, expect, it, vi } from "vitest";
import { useHeldPanelHeight } from "./use-held-panel-height";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

// A stand-in for the panel element: its size is set by the test, and the observer callback is captured so the test can fire a resize.
const panel = { offsetHeight: 0, offsetWidth: 0 };
let resized: (() => void) | undefined;
class FakeResizeObserver {
  constructor(callback: () => void) {
    resized = callback;
  }
  observe() {}
  disconnect() {}
}

// Each call is one render of the host. The panel's ref is set before the first render, as React would set it after mounting.
const use = (key: string) => {
  slots.next = 0;
  return useHeldPanelHeight(key);
};

describe("useHeldPanelHeight", () => {
  beforeEach(() => {
    slots.values.length = 0;
    slots.values[0] = { current: panel };
    panel.offsetHeight = 0;
    panel.offsetWidth = 500;
    resized = undefined;
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  });

  it("holds nothing on the first render", () => {
    panel.offsetHeight = 640;
    expect(use("vault").style).toBeUndefined();
  });

  it("holds the height of the tab before when the tab changes", () => {
    panel.offsetHeight = 640;
    use("vault");
    use("vault");
    use("generated");
    // The hold is set during the render of the new tab, so the render after that carries it.
    expect(use("generated").style).toEqual({ minHeight: 640, transition: "none" });
  });

  it("drops the hold when settle is called", () => {
    panel.offsetHeight = 640;
    use("vault");
    use("vault");
    use("generated");
    const { settle } = use("generated");
    settle();
    expect(use("generated").style).toBeUndefined();
  });

  it("drops the hold when the panel's width changes", () => {
    panel.offsetHeight = 640;
    use("vault");
    use("vault");
    use("generated");
    use("generated");
    panel.offsetWidth = 360;
    resized?.();
    expect(use("generated").style).toBeUndefined();
  });

  it("holds the height the old tab has when the switch happens, not one measured before it grew", () => {
    panel.offsetHeight = 300;
    use("vault");
    use("vault");
    use("generated");
    use("generated");
    // The new tab loaded taller while held; the hold is released and the panel is 800 px.
    panel.offsetHeight = 800;
    resized?.();
    use("generated").settle();
    use("generated");
    use("vault");
    expect(use("vault").style).toEqual({ minHeight: 800, transition: "none" });
  });
});
