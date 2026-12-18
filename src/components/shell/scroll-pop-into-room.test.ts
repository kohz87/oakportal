import { afterEach, describe, expect, it, vi } from "vitest";
import { scrollPopIntoRoom } from "./scroll-pop-into-room";

const PHONE = "(max-width:767.98px),(max-width:900px) and (max-height:560px)";

// A menu whose last line sits at 780px on an 800px-high window.
const pop = { getBoundingClientRect: () => ({ top: 500, bottom: 780 }) } as unknown as HTMLElement;

function stubWindow(phone: boolean) {
  const scrollBy = vi.fn();
  const matchMedia = vi.fn(() => ({ matches: phone }));
  vi.stubGlobal("window", { matchMedia, innerHeight: 800, scrollBy });
  return { scrollBy, matchMedia };
}

afterEach(() => vi.unstubAllGlobals());

describe("scrollPopIntoRoom", () => {
  it("asks for the phone width with the shared phone query", () => {
    const { matchMedia } = stubWindow(false);
    scrollPopIntoRoom(pop);
    expect(matchMedia).toHaveBeenCalledWith(PHONE);
  });
  it("leaves the page alone when the menu fits above the 16px margin on a desktop", () => {
    const { scrollBy } = stubWindow(false);
    scrollPopIntoRoom(pop);
    expect(scrollBy).not.toHaveBeenCalled();
  });
  it("scrolls just far enough to clear the phone dock and Ask Score (150px) when the menu is on a phone", () => {
    const { scrollBy } = stubWindow(true);
    scrollPopIntoRoom(pop);
    expect(scrollBy).toHaveBeenCalledWith({ top: 130 });
  });
});
