import { describe, expect, it } from "vitest";
import { fieldKeyAction, type FieldKeyPress } from "./field-key-action";

const press = (key: string, extra: Partial<FieldKeyPress> = {}) =>
  fieldKeyAction({ key, zone: "inside", editable: false, blocked: false, defaultPrevented: false, modified: false, fullScreen: false, ...extra });

describe("fieldKeyAction", () => {
  it("deletes on Delete and Backspace", () => {
    expect(press("Delete")).toBe("delete");
    expect(press("Backspace")).toBe("delete");
  });

  it("deselects on Escape", () => {
    expect(press("Escape")).toBe("deselect");
  });

  it("acts when nothing is focused (the page body)", () => {
    expect(press("Delete", { zone: "body" })).toBe("delete");
  });

  it("ignores keys that land outside the step", () => {
    expect(press("Delete", { zone: "outside" })).toBeNull();
  });

  it("ignores keys typed into a text box", () => {
    expect(press("Backspace", { editable: true })).toBeNull();
    expect(press("Escape", { editable: true })).toBeNull();
  });

  it("ignores keys in the Ask Score window, menus, popovers and dialogs", () => {
    expect(press("Delete", { blocked: true })).toBeNull();
    expect(press("Escape", { blocked: true })).toBeNull();
  });

  it("ignores a key press something else already handled", () => {
    expect(press("Escape", { defaultPrevented: true })).toBeNull();
  });

  it("ignores keys with a modifier", () => {
    expect(press("Delete", { modified: true })).toBeNull();
  });

  it("leaves Escape to the full screen page, but still deletes", () => {
    expect(press("Escape", { fullScreen: true })).toBeNull();
    expect(press("Delete", { fullScreen: true })).toBe("delete");
  });

  it("ignores other keys", () => {
    expect(press("a")).toBeNull();
  });
});
