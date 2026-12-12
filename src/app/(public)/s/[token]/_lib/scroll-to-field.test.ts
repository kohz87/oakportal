import { describe, expect, it, vi } from "vitest";
import { scrollToField } from "./scroll-to-field";

describe("scrollToField", () => {
  it("scrolls smoothly and focuses without a second scroll when motion is allowed", () => {
    const target = { focus: vi.fn(), scrollIntoView: vi.fn() };
    scrollToField(target as unknown as HTMLElement, false);
    expect(target.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: "center", inline: "center", behavior: "smooth" });
  });

  it("jumps without animation when reduced motion is on", () => {
    const target = { focus: vi.fn(), scrollIntoView: vi.fn() };
    scrollToField(target as unknown as HTMLElement, true);
    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: "center", inline: "center", behavior: "auto" });
  });
});
