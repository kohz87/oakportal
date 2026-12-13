import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPdfDocument } from "@/app/(staff)/documents/esigning/new/_components/load-pdf-document";
import { renderPdfPage } from "@/app/(staff)/documents/esigning/new/_components/render-pdf-page";
import { PageCanvas } from "./PageCanvas";

// A small stand-in for React's state, refs and effects, so the component can run as a plain function. State persists between
// calls, and an effect runs only when its dependencies change, as in React.
const slots = vi.hoisted(() => ({ values: [] as unknown[], deps: [] as (unknown[] | undefined)[], next: 0 }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = slots.next++;
    if (!(index in slots.values)) slots.values[index] = initial;
    const set = (value: unknown) => {
      slots.values[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(slots.values[index]) : value;
    };
    return [slots.values[index], set];
  },
  useRef: (initial: unknown) => {
    const index = slots.next++;
    if (!(index in slots.values)) slots.values[index] = { current: initial };
    return slots.values[index];
  },
  useEffect: (effect: () => unknown, deps?: unknown[]) => {
    const index = slots.next++;
    const previous = slots.deps[index];
    const changed = !previous || !deps || deps.some((value, i) => !Object.is(value, previous[i]));
    if (!changed) return;
    slots.deps[index] = deps;
    effect();
  },
}));
vi.mock("@/app/(staff)/documents/esigning/new/_components/render-pdf-page", () => ({ renderPdfPage: vi.fn() }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({
  loadPdfDocument: vi.fn(async () => ({ getPage: async () => ({ cleanup: () => true }) })),
}));

describe("PageCanvas", () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  const canvas = { width: 600, height: 800, getBoundingClientRect: () => ({ width: 600, height: 800, left: 0, top: 0 }), getContext: () => null };
  const wrap = { getBoundingClientRect: () => ({ width: 600 }) };

  // One render. The first call sets up the refs and the measured width; later calls keep the state they had.
  function renderCanvas(near: boolean, src = "/a.pdf") {
    slots.next = 0;
    return PageCanvas({ src, pageNumber: 2, near });
  }
  function setup(width: number) {
    slots.values.length = 0;
    slots.deps.length = 0;
    slots.values[0] = { current: wrap };
    slots.values[1] = { current: canvas };
    slots.values[2] = width;
    slots.values[3] = "idle";
    slots.values[4] = 0;
  }

  beforeEach(() => {
    setup(600);
    vi.mocked(renderPdfPage).mockReset();
    vi.mocked(renderPdfPage).mockReturnValue({ done: new Promise(() => undefined), cancel: vi.fn() });
    vi.stubGlobal("devicePixelRatio", 1);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is not drawn while the page is far from the screen, and frees its canvas", () => {
    renderCanvas(false);
    expect(renderPdfPage).not.toHaveBeenCalled();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });

  it("loads nothing to free a page that was never drawn, and frees one that was", async () => {
    vi.mocked(loadPdfDocument).mockClear();
    renderCanvas(false);
    await flush();
    expect(loadPdfDocument).not.toHaveBeenCalled();
    renderCanvas(true);
    renderCanvas(false);
    await flush();
    expect(loadPdfDocument).toHaveBeenCalledTimes(1);
  });

  it("draws the page when it comes near, no wider than 1600 pixels", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    setup(1000);
    renderCanvas(true);
    expect(renderPdfPage).toHaveBeenLastCalledWith("/a.pdf", 2, canvas, 1600);
  });

  it("offers Try again when the page cannot be drawn", async () => {
    vi.mocked(renderPdfPage).mockReturnValue({ done: Promise.reject(new Error("broken")), cancel: vi.fn() });
    renderCanvas(true);
    await flush();
    const html = JSON.stringify(renderCanvas(true));
    expect(html).toContain("This page could not be drawn.");
    expect(html).toContain("Try again");
  });
});
