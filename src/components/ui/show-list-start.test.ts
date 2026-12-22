import { afterEach, describe, expect, it, vi } from "vitest";
import { showListStart } from "./show-list-start";

const pagerIn = (top: number) => {
  const list = { getBoundingClientRect: () => ({ top }), scrollIntoView: vi.fn() };
  return { list, pager: { closest: () => ({ parentElement: list }) } as unknown as HTMLElement };
};

describe("showListStart", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([["above", -900, 1], ["below", 1200, 1], ["on", 120, 0]])("with the start %s the screen it scrolls %i times", (_where, top, times) => {
    vi.stubGlobal("window", { innerHeight: 800, getComputedStyle: () => ({ scrollPaddingTop: "auto" }) });
    vi.stubGlobal("document", { documentElement: {} });
    const { list, pager } = pagerIn(top);
    showListStart(pager);
    expect(list.scrollIntoView).toHaveBeenCalledTimes(times);
  });

  it("scrolls when the start is hidden behind the pinned top bar", () => {
    vi.stubGlobal("window", { innerHeight: 800, getComputedStyle: () => ({ scrollPaddingTop: "76px" }) });
    vi.stubGlobal("document", { documentElement: {} });
    const { list, pager } = pagerIn(40);
    showListStart(pager);
    expect(list.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("does nothing without a pager on the page", () => {
    expect(() => showListStart(null)).not.toThrow();
  });
});
