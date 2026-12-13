import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePdfPages } from "./use-pdf-pages";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, effects: [] as (() => unknown)[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = typeof initial === "function" ? (initial as () => unknown)() : initial;
    const set = (value: unknown) => {
      hooks.slots[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(hooks.slots[index]) : value;
    };
    return [hooks.slots[index], set];
  },
  useRef: (initial: unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = { current: initial };
    return hooks.slots[index];
  },
  useEffect: (effect: () => unknown) => void hooks.effects.push(effect),
}));

const loader = vi.hoisted(() => ({ fail: false, load: null as null | ((src: string) => Promise<unknown>) }));
vi.mock("@/app/(staff)/documents/esigning/new/_components/load-pdf-document", () => ({
  loadPdfDocument: (src: string) => loader.load!(src),
}));

// One render: keeps state between calls and runs the effects of that render.
function useHookOnce(src: string, wanted: boolean) {
  hooks.next = 0;
  hooks.effects.length = 0;
  const pages = usePdfPages(src, wanted);
  hooks.effects.splice(0).forEach((effect) => effect());
  return pages;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("usePdfPages", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    loader.fail = false;
    loader.load = async () => ({
      numPages: 2,
      getPage: async (n: number) => ({ getViewport: () => ({ width: 595, height: 800 + n }) }),
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("stays idle until the document is wanted", async () => {
    const pages = useHookOnce("/u/a.pdf", false);
    expect(pages.status).toBe("idle");
  });

  it("loads every page's size once it is wanted", async () => {
    useHookOnce("/u/a.pdf", true);
    await flush();
    const pages = useHookOnce("/u/a.pdf", true);
    expect(pages.status).toBe("ready");
    expect(pages.sizes).toEqual([
      { width: 595, height: 801 },
      { width: 595, height: 802 },
    ]);
  });

  it("shows an error, and loads again when retried", async () => {
    loader.load = async () => {
      throw new Error("broken");
    };
    const failed = useHookOnce("/u/a.pdf", true);
    await flush();
    expect((useHookOnce("/u/a.pdf", true)).status).toBe("error");

    loader.load = async () => ({ numPages: 1, getPage: async () => ({ getViewport: () => ({ width: 300, height: 400 }) }) });
    failed.retry();
    useHookOnce("/u/a.pdf", true);
    await flush();
    const again = useHookOnce("/u/a.pdf", true);
    expect(again.status).toBe("ready");
    expect(again.sizes).toEqual([{ width: 300, height: 400 }]);
  });
});
