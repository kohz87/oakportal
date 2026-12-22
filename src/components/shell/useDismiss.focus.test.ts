import { afterEach, describe, expect, it, vi } from "vitest";
import { useDismiss } from "./useDismiss";

// A menu closes when focus goes elsewhere. The hook is called as a plain function and a stand-in document hands it focus moves.
const effects = vi.hoisted(() => ({ cleanups: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: (value: unknown = null) => ({ current: value }),
  useEffect: (effect: () => void | (() => void)) => {
    const cleanup = effect();
    if (cleanup) effects.cleanups.push(cleanup);
  },
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/x" }));

type Node = { inside?: boolean; ancestor?: boolean; calendar?: boolean; modal?: boolean; around?: boolean };

afterEach(() => {
  effects.cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.unstubAllGlobals();
});

const useOpenMenu = () => {
  const listeners = new Map<string, (event: { target: unknown }) => void>();
  vi.stubGlobal("document", { addEventListener: (type: string, listener: never) => listeners.set(type, listener), removeEventListener: (type: string) => listeners.delete(type) });
  const area = { contains: (node: Node) => node.inside === true };
  const close = vi.fn();
  useDismiss({ current: area as never }, true, close);
  close.mockClear(); // useDismiss also closes on arriving at a page
  const focus = (node: Node) => {
    const target = {
      ...node,
      contains: (other: unknown) => node.ancestor === true && other === area,
      closest: (selector: string) => (node.calendar && selector.includes("keeps-parent-open") ? {} : node.modal && selector.includes("aria-modal") ? { contains: () => node.around === true } : null),
    };
    listeners.get("focusin")?.({ target });
  };
  return { close, focus };
};

describe("an open menu and keyboard focus", () => {
  it("closes when focus moves outside it", () => {
    const { close, focus } = useOpenMenu();
    focus({});
    expect(close).toHaveBeenCalledOnce();
  });

  it("closes a menu in a drawer when focus moves to another part of that drawer", () => {
    const { close, focus } = useOpenMenu();
    focus({ modal: true, around: true });
    expect(close).toHaveBeenCalledOnce();
  });

  it("stays open while focus is inside it, on a box around it, in its date calendar or in a dialog it opened", () => {
    const { close, focus } = useOpenMenu();
    for (const node of [{ inside: true }, { ancestor: true }, { calendar: true }, { modal: true }]) focus(node);
    expect(close).not.toHaveBeenCalled();
  });
});
