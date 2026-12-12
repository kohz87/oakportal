import { afterEach, describe, expect, it, vi } from "vitest";
import { useStickyOffsets } from "./use-sticky-offsets";

vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (effect: () => unknown) => void effect(),
}));

describe("useStickyOffsets", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sets the header's height, and header plus bar, on the page", () => {
    let measure = () => undefined as void;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          measure = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const set = vi.fn();
    const parts: Record<string, { offsetHeight: number }> = { ".sgn-head": { offsetHeight: 120 }, ".sgn-bar": { offsetHeight: 80 } };
    const root = { querySelector: (selector: string) => parts[selector] ?? null, style: { setProperty: set } } as unknown as HTMLElement;
    useStickyOffsets({ current: root });
    measure();
    expect(set).toHaveBeenCalledWith("--sgn-head-h", "120px");
    expect(set).toHaveBeenCalledWith("--sgn-top", "200px");
  });
});
