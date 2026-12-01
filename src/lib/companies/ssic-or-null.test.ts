import { describe, expect, it } from "vitest";
import { ssicOrNull } from "./ssic-or-null";

describe("ssicOrNull", () => {
  it("keeps exactly five digits", () => {
    expect(ssicOrNull("62011")).toBe("62011");
    expect(ssicOrNull(" 62011 ")).toBe("62011");
  });
  it("gives null for anything else", () => {
    for (const bad of ["", "  ", null, undefined, "6201", "620111", "abcde", "62O11", "6 2011"]) expect(ssicOrNull(bad)).toBeNull();
  });
});
