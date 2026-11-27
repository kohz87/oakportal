import { describe, expect, it } from "vitest";
import { publicFieldAria } from "./public-field-aria";

describe("publicFieldAria", () => {
  it("is empty without an error", () => {
    expect(publicFieldAria("pf-a", null, true)).toEqual({});
  });
  it("marks the field and points at its message", () => {
    expect(publicFieldAria("pf-a", "Required", false)).toEqual({ "aria-invalid": true, "aria-describedby": "pf-a-error" });
  });
  it("focuses the first wrong field", () => {
    expect(publicFieldAria("pf-a", "Required", true).autoFocus).toBe(true);
  });
});
