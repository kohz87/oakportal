import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageThumb } from "./PageThumb";
import { renderPdfPage } from "./render-pdf-page";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const slot = (initial: () => unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial();
    return index;
  };
  return {
    ...(await original<typeof import("react")>()),
    useState: (initial: unknown) => {
      const index = slot(() => initial);
      return [hooks.slots[index], (value: unknown) => void (hooks.slots[index] = value)];
    },
    useRef: (initial: unknown) => hooks.slots[slot(() => ({ current: initial ?? {} }))],
    // Runs again only when something it depends on changed, as React does.
    useEffect: (effect: () => void, deps: unknown[]) => {
      const last = hooks.slots[slot(() => ({ deps: null }))] as { deps: unknown[] | null };
      if (last.deps && deps.every((value, index) => Object.is(value, last.deps![index]))) return;
      last.deps = deps;
      effect();
    },
  };
});
vi.mock("./use-near-view", () => ({ useNearView: () => true }));
vi.mock("./render-pdf-page", () => ({ renderPdfPage: vi.fn() }));

describe("a page thumbnail's states", () => {
  const onPage = vi.fn();
  const thumb = () => {
    hooks.next = 0;
    return PageThumb({ src: "x", page: 1, current: false, marks: [], onPage }) as ReactElement<{ onClick: () => void }>;
  };
  const draw = (done: Promise<unknown>) => vi.mocked(renderPdfPage).mockReturnValue({ done, cancel: vi.fn() } as never);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    hooks.slots.length = 0;
    vi.clearAllMocks();
  });

  it("holds its place while loading and takes the page's shape once drawn", async () => {
    draw(Promise.resolve({ width: 800, height: 600 }));
    expect(renderToStaticMarkup(thumb())).toContain("esg-thumb-page wait");
    await settle();
    expect(renderToStaticMarkup(thumb())).toContain('class="esg-thumb-page"');
  });

  it("says it could not be drawn, and draws again when pressed", async () => {
    draw(Promise.reject(new Error("bad file")));
    thumb();
    await settle();
    draw(new Promise(() => {}));
    const failed = thumb();
    const html = renderToStaticMarkup(failed);
    expect(html).toContain('aria-label="Page 1, could not be drawn. Press to try again"');
    expect(html).toContain("!");
    vi.mocked(renderPdfPage).mockClear();
    failed.props.onClick();
    expect(onPage).toHaveBeenCalledWith(1);
    expect(renderToStaticMarkup(thumb())).toContain("…");
    expect(renderPdfPage).toHaveBeenCalled();
  });
});
