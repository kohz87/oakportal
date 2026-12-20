import { describe, expect, it } from "vitest";
import { publicFieldAria } from "./public-field-aria";

const none = { error: null, focus: false };

describe("publicFieldAria", () => {
  it("is empty with nothing to say", () => {
    expect(publicFieldAria("pf-a", { ...none, focus: true })).toEqual({});
  });
  it("marks the field and points at its message", () => {
    expect(publicFieldAria("pf-a", { error: "Required", focus: false })).toEqual({ "aria-invalid": true, "aria-describedby": "pf-a-error" });
  });
  it("focuses the first wrong field only", () => {
    expect(publicFieldAria("pf-a", { error: "Required", focus: true }).autoFocus).toBe(true);
    expect(publicFieldAria("pf-a", { ...none, focus: true }).autoFocus).toBeUndefined();
  });
  it("lists hint, help, note and error in reading order, without any error", () => {
    expect(publicFieldAria("pf-a", { ...none, hint: true, tip: true, note: true })["aria-describedby"]).toBe("pf-a-hint pf-a-help pf-a-note");
    const full = publicFieldAria("pf-a", { error: "Bad", focus: false, hint: true, tip: true, note: true });
    expect(full["aria-describedby"]).toBe("pf-a-hint pf-a-help pf-a-note pf-a-error");
    expect(full["aria-invalid"]).toBe(true);
  });
  it("names a control whose label is hidden", () => {
    expect(publicFieldAria("pf-a", { ...none, name: "Your phone number" })["aria-label"]).toBe("Your phone number");
    expect(publicFieldAria("pf-a", none)["aria-label"]).toBeUndefined();
  });
});
