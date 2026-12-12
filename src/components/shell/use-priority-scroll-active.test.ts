import { describe, expect, it, vi } from "vitest";
import { usePriorityScrollActive } from "./use-priority-scroll-active";

// Run the effect at once, so the hook can be called as a plain function on a fake strip.
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), useEffect: (run: () => void) => run() }));

describe("usePriorityScrollActive", () => {
  const rect = (left: number, width: number) => ({ left, width }) as DOMRect;

  it("keeps the current tab 44px clear of the scroll arrow", () => {
    // A 300px strip; the active tab ends exactly at its right edge, under the arrow.
    const tab = { getBoundingClientRect: () => rect(220, 80) };
    const strip = {
      scrollLeft: 0,
      scrollWidth: 600,
      clientWidth: 300,
      getBoundingClientRect: () => rect(0, 300),
      querySelectorAll: () => [{ firstElementChild: tab }],
    };
    usePriorityScrollActive({ current: strip as never }, 0);
    expect(strip.scrollLeft).toBe(44);
  });
});
