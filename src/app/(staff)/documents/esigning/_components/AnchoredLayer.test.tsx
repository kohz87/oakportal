import { type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElement } from "../../../../../../tests/helpers/find-element";
import { AnchoredLayer } from "./AnchoredLayer";

// There is no DOM: the component is called as a function with stand-in hooks, and the document listeners it adds are caught.
const hooks = vi.hoisted(() => ({ live: false, slots: [] as unknown[], next: 0, listeners: new Map<string, (event: unknown) => void>(), focused: 0 }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  const slot = <T,>(initial: () => T): T => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial();
    return hooks.slots[index] as T;
  };
  return {
    ...react,
    useId: () => (hooks.live ? "layer" : react.useId()),
    useState: (initial: unknown) => {
      if (!hooks.live) return react.useState(initial);
      const box = slot(() => ({ value: initial }));
      return [box.value, (value: unknown) => (box.value = typeof value === "function" ? (value as (previous: unknown) => unknown)(box.value) : value)];
    },
    useRef: (initial: unknown) => (hooks.live ? slot(() => ({ current: initial })) : react.useRef(initial)),
    useCallback: (fn: () => void, deps: unknown[]) => (hooks.live ? fn : react.useCallback(fn, deps)),
    useEffect: (effect: () => void) => (hooks.live ? void effect() : react.useEffect(effect)),
    useLayoutEffect: (effect: () => void) => (hooks.live ? undefined : react.useLayoutEffect(effect)),
  };
});

type ButtonProps = { "aria-expanded": boolean; onClick: (event: unknown) => void };

const props = { label: "Documents", buttonLabel: "3 documents in Lantern pack", buttonClassName: "btn sm", button: "3 documents", children: <p>Inside</p> };

describe("AnchoredLayer", () => {
  it("renders a closed button that names the layer and is not expanded, with no layer in the page", () => {
    const html = renderToStaticMarkup(<AnchoredLayer {...props} />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="3 documents in Lantern pack"');
    expect(html).toContain('class="btn sm"');
    expect(html).not.toContain("esg-layer");
    expect(html).not.toContain("Inside");
  });

  describe("once opened", () => {
    beforeEach(() => {
      hooks.live = true;
      hooks.slots.length = 0;
      hooks.listeners.clear();
      hooks.focused = 0;
      const listen = (type: string, listener: (event: unknown) => void) => void hooks.listeners.set(type, listener);
      vi.stubGlobal("Node", class {});
      vi.stubGlobal("document", { addEventListener: listen, removeEventListener: () => {} });
      vi.stubGlobal("window", { addEventListener: listen, removeEventListener: () => {}, clearTimeout: () => {}, setTimeout: (run: () => void) => run() });
    });
    afterEach(() => {
      hooks.live = false;
      vi.unstubAllGlobals();
    });

    const button = () => {
      hooks.next = 0;
      return findElement<ButtonProps>(AnchoredLayer(props), "button") as ReactElement<ButtonProps> & { props: { ref?: unknown } };
    };
    const open = () => {
      const trigger = button();
      // Give the button's ref something that can be focused.
      (trigger.props as unknown as { ref: { current: unknown } }).ref.current = { focus: () => hooks.focused++, contains: () => false };
      trigger.props.onClick({ stopPropagation: () => {} });
      expect(button().props["aria-expanded"]).toBe(true);
    };

    it("closes on Escape and puts the focus back on the button", () => {
      open();
      hooks.listeners.get("keydown")!({ key: "Escape" });
      expect(button().props["aria-expanded"]).toBe(false);
      expect(hooks.focused).toBe(1);
    });

    // The button's place on screen, then a scroll of the page.
    const scrollWithButtonAt = (top: number) => {
      const ref = (button().props as unknown as { ref: { current: { getBoundingClientRect: () => object } } }).ref;
      ref.current.getBoundingClientRect = () => ({ top, bottom: top + 30, left: 100, right: 200 });
      Object.assign(window, { innerWidth: 1000, innerHeight: 800 });
      hooks.listeners.get("scroll")!({ target: null });
    };

    it("stays open when the page scrolls with its button still in view, as tabbing to it can", () => {
      open();
      scrollWithButtonAt(400);
      expect(button().props["aria-expanded"]).toBe(true);
    });

    it("closes once its button has scrolled out of view", () => {
      open();
      scrollWithButtonAt(-100);
      expect(button().props["aria-expanded"]).toBe(false);
    });

    it("closes on a click outside", () => {
      open();
      hooks.listeners.get("mousedown")!({ target: null });
      expect(button().props["aria-expanded"]).toBe(false);
      // Focus was not in the layer or on the button, so it is left alone.
      expect(hooks.focused).toBe(0);
    });

    it("gives the focus back to the button when an outside click leaves it nowhere", () => {
      open();
      const ref = (button().props as unknown as { ref: { current: { contains: (node: unknown) => boolean } } }).ref;
      ref.current.contains = (node) => node === "inside";
      const page = document as unknown as { activeElement: unknown; body: unknown };
      page.body = "body";
      page.activeElement = "inside";
      // The browser drops the focus on the page after the handler; the timer runs after that.
      vi.stubGlobal("window", {
        setTimeout: (run: () => void) => {
          page.activeElement = page.body;
          run();
        },
        removeEventListener: () => {},
      });
      hooks.listeners.get("mousedown")!({ target: null });
      expect(hooks.focused).toBe(1);
    });
  });
});
