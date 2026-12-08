import { describe, expect, it } from "vitest";
import { pickerBackVisible } from "./picker-back-visible";

describe("pickerBackVisible", () => {
  it("is on inside a folder and off at the top", () => {
    expect(pickerBackVisible(0)).toBe(false);
    expect(pickerBackVisible(1)).toBe(true);
    expect(pickerBackVisible(3)).toBe(true);
  });
});
