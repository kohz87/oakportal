import { describe, expect, it } from "vitest";
import { registerOverlay } from "./register-overlay";
import { shouldAskBeforeClosing } from "./should-ask-before-closing";
import { watchTyped } from "./watch-typed";

// A stand-in for the dialog panel and for the field typed in: the panel is its own field, inside a form.
class FakePanel extends EventTarget {
  closest(selector: string): unknown {
    return selector === "form" || selector === "[role=dialog]" ? this : null;
  }
}

describe("Escape in a dialog with typed text", () => {
  it("asks 'Discard what you typed?' (never closes silently) once text was typed, and closes at once when nothing was", () => {
    const panel = new FakePanel();
    const memory = { typed: false };
    const stop = watchTyped(panel, memory);
    expect(shouldAskBeforeClosing(true, memory.typed)).toBe(false);
    panel.dispatchEvent(new Event("input"));
    expect(memory.typed).toBe(true);
    expect(shouldAskBeforeClosing(true, memory.typed)).toBe(true);
    stop();
  });
  it("still asks after 'Keep editing' (the question dialog on top has gone), and a quick picker that opts out never asks", () => {
    const dialog = registerOverlay();
    const question = registerOverlay();
    expect(dialog.isTop()).toBe(false);
    expect(question.isTop()).toBe(true);
    question.release();
    expect(dialog.isTop()).toBe(true);
    expect(shouldAskBeforeClosing(true, true)).toBe(true);
    expect(shouldAskBeforeClosing(false, true)).toBe(false);
    dialog.release();
  });
});
