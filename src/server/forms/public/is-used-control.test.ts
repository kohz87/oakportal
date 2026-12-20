import { describe, expect, it } from "vitest";
import { isUsedControl } from "./is-used-control";

describe("isUsedControl", () => {
  it("skips an unticked radio or checkbox and any disabled control, including one a fieldset disables", () => {
    expect(isUsedControl({ name: "a", type: "radio", value: "x", checked: false })).toBe(false);
    expect(isUsedControl({ name: "a", type: "checkbox", value: "x", checked: true })).toBe(true);
    expect(isUsedControl({ name: "a", type: "text", value: "x", disabled: true })).toBe(false);
    expect(isUsedControl({ name: "a", type: "text", value: "x", matches: (selector) => selector === ":disabled" })).toBe(false);
    expect(isUsedControl({ name: "a", type: "text", value: "x" })).toBe(true);
  });
});
