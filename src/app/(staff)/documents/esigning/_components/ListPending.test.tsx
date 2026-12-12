import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ListPending } from "./ListPending";

// live: call the component as a function with stand-in state, so a click can be replayed without a DOM.
const hooks = vi.hoisted(() => ({ live: false, pending: false, address: "tab=all", deps: "" }));
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return {
    ...react,
    useState: (initial: unknown) => (hooks.live ? [hooks.pending, (value: boolean) => (hooks.pending = value)] : react.useState(initial)),
    // As React: the effect runs on the first call and again only when what it depends on changes.
    useEffect: (effect: () => void, deps: unknown[]) => {
      if (!hooks.live) return react.useEffect(effect, deps);
      const key = JSON.stringify(deps);
      if (key !== hooks.deps) {
        hooks.deps = key;
        effect();
      }
    },
  };
});
vi.mock("next/navigation", () => ({
  usePathname: () => "/documents/esigning",
  useSearchParams: () => new URLSearchParams(hooks.address),
}));

type Props = { "aria-busy": boolean; onClickCapture: (event: unknown) => void };

afterEach(() => {
  hooks.live = false;
  hooks.pending = false;
  hooks.address = "tab=all";
  hooks.deps = "";
  vi.unstubAllGlobals();
});

describe("ListPending", () => {
  it("renders its children, not busy, with a status region for the loading note", () => {
    const html = renderToStaticMarkup(
      <ListPending>
        <p>The table</p>
      </ListPending>,
    );
    expect(html).toContain("The table");
    expect(html).toContain('aria-busy="false"');
    expect(html).toContain('role="status"');
  });

  // A list shown at `search`, with a way to click a link in it and to read whether it says it is loading.
  const liveList = (search: string) => {
    hooks.live = true;
    class Anchor {
      constructor(readonly href: string) {}
      closest() {
        return this;
      }
      hasAttribute() {
        return false;
      }
      getAttribute() {
        return this.href;
      }
    }
    vi.stubGlobal("Element", Anchor);
    vi.stubGlobal("window", { location: { search } });
    const view = () => ListPending({ children: null }).props as Props;
    view();
    return {
      click: (href: string) => view().onClickCapture({ button: 0, target: new Anchor(href) }),
      busy: () => view()["aria-busy"],
    };
  };

  it("says it is loading after a click on a tab or page link, and not after a link elsewhere", () => {
    const list = liveList("");
    list.click("/documents/esigning/e1?back=x");
    expect(list.busy()).toBe(false);
    list.click("/documents/esigning?tab=done");
    expect(list.busy()).toBe(true);
    list.click("/documents/esigning/e1?back=x");
    expect(list.busy()).toBe(true);
  });

  it("stops when the tab already shown is clicked before the other has arrived", () => {
    const list = liveList("?tab=wait");
    list.click("/documents/esigning?tab=done");
    list.click("/documents/esigning?tab=wait");
    expect(list.busy()).toBe(false);
  });

  it("stops when the new address arrives", () => {
    const list = liveList("");
    list.click("/documents/esigning?tab=done");
    expect(list.busy()).toBe(true);
    hooks.address = "tab=done";
    list.busy();
    expect(list.busy()).toBe(false);
  });
});
