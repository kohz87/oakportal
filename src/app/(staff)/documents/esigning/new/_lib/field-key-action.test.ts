import { describe, expect, it } from "vitest";
import { fieldKeyAction, type FieldKeyPress } from "./field-key-action";

const press = (key: string, extra: Partial<FieldKeyPress> = {}) =>
  fieldKeyAction({
    key,
    zone: "inside",
    onPage: true,
    editable: false,
    blocked: false,
    defaultPrevented: false,
    command: false,
    shift: false,
    alt: false,
    fullScreen: false,
    selected: true,
    armed: false,
    ...extra,
  });

describe("fieldKeyAction", () => {
  it("deletes the selected field on Delete and Backspace, and does nothing with none selected", () => {
    expect(press("Delete")).toBe("delete");
    expect(press("Backspace")).toBe("delete");
    expect(press("Delete", { selected: false })).toBeNull();
  });

  it("disarms on the first Escape and deselects on the next", () => {
    expect(press("Escape", { armed: true })).toBe("disarm");
    expect(press("Escape", { armed: true, selected: false })).toBe("disarm");
    expect(press("Escape")).toBe("deselect");
    expect(press("Escape", { selected: false })).toBeNull();
  });

  it("leaves Escape to the full screen page, but still deletes", () => {
    expect(press("Escape", { fullScreen: true, armed: true })).toBeNull();
    expect(press("Delete", { fullScreen: true })).toBe("delete");
  });

  it("moves the selected field with the arrows, further with Shift", () => {
    expect(press("ArrowRight")).toEqual({ nudge: [0.005, 0] });
    expect(press("ArrowUp", { shift: true })).toEqual({ nudge: [0, -0.02] });
    expect(press("ArrowLeft", { onPage: false, zone: "body" })).toEqual({ nudge: [-0.005, 0] });
    expect(press("ArrowDown", { onPage: false })).toBeNull();
    expect(press("ArrowDown", { selected: false })).toBeNull();
  });

  it("undoes, redoes and duplicates with Ctrl or Cmd, selected or not", () => {
    expect(press("z", { command: true, selected: false })).toBe("undo");
    expect(press("Z", { command: true, shift: true })).toBe("redo");
    expect(press("y", { command: true })).toBe("redo");
    expect(press("d", { command: true })).toBe("duplicate");
    expect(press("d", { command: true, selected: false })).toBeNull();
    expect(press("s", { command: true })).toBeNull();
    expect(press("Delete", { command: true })).toBeNull();
  });

  it("acts when nothing is focused (the page body)", () => {
    expect(press("Delete", { zone: "body", onPage: false })).toBe("delete");
  });

  it("ignores keys outside the step, in text boxes, in other windows and already handled", () => {
    expect(press("Delete", { zone: "outside" })).toBeNull();
    expect(press("Backspace", { editable: true })).toBeNull();
    expect(press("z", { command: true, editable: true })).toBeNull();
    expect(press("Delete", { blocked: true })).toBeNull();
    expect(press("Escape", { defaultPrevented: true })).toBeNull();
    expect(press("Delete", { alt: true })).toBeNull();
    expect(press("a")).toBeNull();
  });
});
