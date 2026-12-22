import { afterEach, describe, expect, it, vi } from "vitest";
import { useOverlay } from "@/components/ui/useOverlay";
import { useDismiss } from "./useDismiss";

// Escape with a menu open inside a drawer closes only the menu. The two hooks are called as plain functions, their effects
// run at once, and a stand-in document hands the key to its listeners in the order they were added, as a page does.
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
vi.mock("@/components/ui/useFocusTrap", () => ({ useFocusTrap: () => {} }));
vi.mock("@/components/ui/useErrorIntoView", () => ({ useErrorIntoView: () => {} }));
vi.mock("@/components/ui/lock-page-scroll", () => ({ lockPageScroll: () => () => {} }));

afterEach(() => {
  effects.cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
  vi.unstubAllGlobals();
});

describe("Escape with a menu open in a drawer", () => {
  it("closes the menu first, and the drawer only on the next press", () => {
    const listeners = new Set<(event: { key: string }) => void>();
    vi.stubGlobal("HTMLElement", class {});
    vi.stubGlobal("document", {
      activeElement: null,
      addEventListener: (type: string, listener: (event: { key: string }) => void) => type === "keydown" && listeners.add(listener),
      removeEventListener: (type: string, listener: (event: { key: string }) => void) => type === "keydown" && listeners.delete(listener),
    });
    const press = () => [...listeners].forEach((listener) => listener({ key: "Escape" }));
    const closeDrawer = vi.fn();
    useOverlay(true, { current: null }, closeDrawer);
    const drawerCleanups = effects.cleanups.length;
    const closeMenu = vi.fn();
    useDismiss({ current: null }, true, closeMenu);
    closeMenu.mockClear(); // useDismiss also closes on arriving at a page

    press();
    expect(closeMenu).toHaveBeenCalledOnce();
    expect(closeDrawer).not.toHaveBeenCalled();

    effects.cleanups.splice(drawerCleanups).forEach((cleanup) => cleanup()); // the menu has closed
    press();
    expect(closeDrawer).toHaveBeenCalledOnce();
  });
});
