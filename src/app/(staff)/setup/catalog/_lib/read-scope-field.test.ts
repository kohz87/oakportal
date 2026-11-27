import { describe, expect, it } from "vitest";
import { readScopeField } from "./read-scope-field";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

describe("readScopeField", () => {
  it("is undefined when the form has no scope field, so the stored scope stays", () => {
    expect(readScopeField(form({ name: "Annual return" }))).toBeUndefined();
  });
  it("is null when None yet is chosen", () => {
    expect(readScopeField(form({ sowPartialId: "" }))).toBeNull();
  });
  it("is the chosen id", () => {
    expect(readScopeField(form({ sowPartialId: " abc " }))).toBe("abc");
  });
});
