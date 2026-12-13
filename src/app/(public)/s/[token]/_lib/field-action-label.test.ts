import { describe, expect, it } from "vitest";
import { fieldActionLabel } from "./field-action-label";

describe("fieldActionLabel", () => {
  it.each([
    ["SIGNATURE", "Sign here"],
    ["INITIALS", "Initial here"],
    ["CHECKBOX", "Tick"],
    ["DATE_SIGNED", "Date signed"],
    ["TEXT", "Fill in"],
    ["NAME", "Fill in"],
    ["COMPANY", "Fill in"],
    ["TITLE", "Fill in"],
  ])("labels %s as %s", (type, label) => {
    expect(fieldActionLabel(type)).toBe(label);
  });
});
