import { describe, expect, it, vi } from "vitest";
import { FIRST_INVALID_SELECTOR, FORM_SUMMARY_SELECTOR, focusFirstInvalid } from "./focus-first-invalid";

describe("focusFirstInvalid", () => {
  it("focuses the first control the form finds", () => {
    const focus = vi.fn();
    const form = { querySelector: vi.fn(() => ({ focus })) };
    expect(focusFirstInvalid(form as never)).toBe(true);
    expect(form.querySelector).toHaveBeenCalledWith(FIRST_INVALID_SELECTOR);
    expect(focus).toHaveBeenCalledOnce();
  });
  it("falls back to the summary when no field has a message, so a failed save is never silent", () => {
    const focus = vi.fn();
    const form = { querySelector: vi.fn((selector: string) => (selector === FORM_SUMMARY_SELECTOR ? { focus } : null)) };
    expect(focusFirstInvalid(form as never)).toBe(true);
    expect(focus).toHaveBeenCalledOnce();
  });
  it("does nothing when there is neither", () => {
    expect(focusFirstInvalid({ querySelector: () => null } as never)).toBe(false);
    expect(focusFirstInvalid(null)).toBe(false);
  });
  it("looks at marked-invalid controls and at fields that show a message, never hidden or disabled ones", () => {
    expect(FIRST_INVALID_SELECTOR).toContain('[aria-invalid="true"]');
    expect(FIRST_INVALID_SELECTOR).toContain('.field:has([role="alert"])');
    expect(FIRST_INVALID_SELECTOR).toContain(":not(:disabled)");
  });
});
