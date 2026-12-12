import { describe, expect, it } from "vitest";
import { layerState, type LayerEvent, type LayerState } from "./layer-state";

const CLOSED: LayerState = {
  pinned: false,
  hover: false,
  focus: false,
  dismissed: false,
};
const isOpen = (state: LayerState) =>
  !state.dismissed && (state.pinned || state.hover || state.focus);
const run = (...events: LayerEvent[]) => events.reduce(layerState, CLOSED);

describe("layerState", () => {
  it("opens on a tap, and closes on the next tap", () => {
    expect(isOpen(run("enter", "focus", "click"))).toBe(true);
    expect(isOpen(run("enter", "focus", "click", "click"))).toBe(false);
  });

  it("opens on hover and closes when the pointer leaves", () => {
    expect(isOpen(run("enter"))).toBe(true);
    expect(isOpen(run("enter", "leave"))).toBe(false);
  });

  it("stays open while focused and hovered, until both have gone", () => {
    expect(isOpen(run("focus", "enter", "leave"))).toBe(true);
  });

  it("stays closed after a dismiss, even when focus comes back", () => {
    expect(isOpen(run("focus", "dismiss", "focus"))).toBe(false);
  });

  it("opens again once focus has left and come back", () => {
    expect(isOpen(run("blur", "focus"))).toBe(true);
  });
});
