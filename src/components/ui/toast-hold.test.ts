import { describe, expect, it } from "vitest";
import { NOT_HELD, TOAST_HOLD_CAP_MS, TOAST_RELEASE_MS, toastHoldStep } from "./toast-hold";

describe("toastHoldStep", () => {
  it("holds until the cap while a button is hovered", () => {
    const step = toastHoldStep(NOT_HELD, "enter", 1000);
    expect(step.state).toEqual({ holds: 1, heldSince: 1000 });
    expect(step.delay).toBe(TOAST_HOLD_CAP_MS);
  });
  it("counts down the cap, not a fresh one, when the button is entered again later", () => {
    const first = toastHoldStep(NOT_HELD, "enter", 1000);
    const second = toastHoldStep(first.state, "enter", 11000);
    expect(second.state.holds).toBe(2);
    expect(second.delay).toBe(TOAST_HOLD_CAP_MS - 10000);
  });
  it("stays held while one of two holds (hover and focus) remains", () => {
    const both = toastHoldStep(toastHoldStep(NOT_HELD, "enter", 0).state, "enter", 10);
    const one = toastHoldStep(both.state, "leave", 100);
    expect(one.delay).toBeNull();
    expect(one.state.holds).toBe(1);
  });
  it("goes a little later once the last hold ends", () => {
    const held = toastHoldStep(NOT_HELD, "enter", 0).state;
    const released = toastHoldStep(held, "leave", 5000);
    expect(released.delay).toBe(TOAST_RELEASE_MS);
    expect(released.state).toEqual(NOT_HELD);
  });
  it("goes at once when the cap has already run out", () => {
    const held = toastHoldStep(NOT_HELD, "enter", 0).state;
    expect(toastHoldStep(held, "leave", TOAST_HOLD_CAP_MS + 5).delay).toBe(0);
  });
  it("never goes below zero holds on a stray leave", () => {
    expect(toastHoldStep(NOT_HELD, "leave", 0).state.holds).toBe(0);
  });
  it("never goes sooner than its own time when a pointer only brushed over the button", () => {
    const fresh = { ...NOT_HELD, until: 8000 };
    const over = toastHoldStep(fresh, "enter", 2000);
    const off = toastHoldStep(over.state, "leave", 2500);
    expect(off.delay).toBe(5500);
    expect(off.state).toEqual({ holds: 0, heldSince: null, until: 8000 });
  });
  it("still stays a little longer after a late release, and the cap still wins", () => {
    const late = toastHoldStep(toastHoldStep({ ...NOT_HELD, until: 8000 }, "enter", 7000).state, "leave", 9000);
    expect(late.delay).toBe(TOAST_RELEASE_MS);
    const capped = toastHoldStep(toastHoldStep({ ...NOT_HELD, until: 8000 }, "enter", 0).state, "leave", TOAST_HOLD_CAP_MS - 100);
    expect(capped.delay).toBe(100);
  });
});
