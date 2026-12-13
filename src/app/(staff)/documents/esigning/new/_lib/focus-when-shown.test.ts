import { describe, expect, it, vi } from "vitest";
import { focusWhenShown } from "./focus-when-shown";

const now = (run: () => void) => run();

function fakeElement(hasTabindex: boolean) {
  return {
    hasAttribute: vi.fn(() => hasTabindex),
    setAttribute: vi.fn(),
    scrollIntoView: vi.fn(),
    focus: vi.fn(),
  };
}

describe("focusWhenShown", () => {
  it("scrolls to and focuses the element once it is found, after it has been drawn", () => {
    const element = fakeElement(true);
    const find = vi.fn().mockReturnValueOnce(null).mockReturnValueOnce(null).mockReturnValue(element);
    focusWhenShown("wizard-page", find as never, now, 30);
    expect(find).toHaveBeenCalledTimes(3);
    expect(element.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(element.scrollIntoView).toHaveBeenCalledWith({ block: "center" });
    expect(element.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("gives the element a tabindex when it has none", () => {
    const element = fakeElement(false);
    focusWhenShown("x", () => element as never, now);
    expect(element.setAttribute).toHaveBeenCalledWith("tabindex", "-1");
  });

  it("leaves an element that already has a tabindex alone", () => {
    const element = fakeElement(true);
    focusWhenShown("x", () => element as never, now);
    expect(element.setAttribute).not.toHaveBeenCalled();
  });

  it("stops looking after the given number of tries", () => {
    const find = vi.fn(() => null);
    focusWhenShown("x", find, now, 4);
    expect(find).toHaveBeenCalledTimes(4);
  });
});
