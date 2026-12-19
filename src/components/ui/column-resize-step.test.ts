import { describe, expect, it } from "vitest";
import { columnResizeStep } from "./column-resize-step";

describe("columnResizeStep", () => {
  it("moves 16px per arrow, and 64px with Shift", () => {
    expect(columnResizeStep({ key: "ArrowLeft", shiftKey: false })).toBe(-16);
    expect(columnResizeStep({ key: "ArrowRight", shiftKey: false })).toBe(16);
    expect(columnResizeStep({ key: "ArrowLeft", shiftKey: true })).toBe(-64);
    expect(columnResizeStep({ key: "ArrowRight", shiftKey: true })).toBe(64);
  });

  it("ignores every other key", () => {
    expect(columnResizeStep({ key: "Home", shiftKey: false })).toBeNull();
    expect(columnResizeStep({ key: "Enter", shiftKey: false })).toBeNull();
    expect(columnResizeStep({ key: "ArrowUp", shiftKey: false })).toBeNull();
  });
});
