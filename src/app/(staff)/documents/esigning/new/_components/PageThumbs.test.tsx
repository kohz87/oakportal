import { beforeEach, describe, expect, it, vi } from "vitest";
import { PageThumbs } from "./PageThumbs";

const strip = vi.hoisted(() => ({ element: null as unknown }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useRef: () => ({ current: strip.element }),
  useEffect: (effect: () => void) => void effect(),
}));

describe("PageThumbs", () => {
  const scrollIntoView = vi.fn();
  const element = { scrollTop: 100, scrollLeft: 0, getBoundingClientRect: () => ({ top: 0, bottom: 300, left: 0, right: 80 }), querySelector: vi.fn() };
  const thumbAt = (top: number) => element.querySelector.mockReturnValue({ scrollIntoView, getBoundingClientRect: () => ({ top, bottom: top + 100, left: 0, right: 76 }) });
  const show = () => PageThumbs({ src: "x", pageCount: 3, page: 2, marks: new Map(), onPage: () => undefined });

  beforeEach(() => {
    element.scrollTop = 100;
    strip.element = element;
  });

  it("scrolls only the strip to bring the current page into view, never the window", () => {
    thumbAt(250);
    show();
    expect(element.scrollTop).toBe(150);
    thumbAt(-30);
    show();
    expect(element.scrollTop).toBe(120);
    thumbAt(50);
    show();
    expect(element.scrollTop).toBe(120);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
