import { describe, expect, it } from "vitest";
import { enumOptions } from "./enum-options";

describe("enumOptions", () => {
  it("reads string options", () => {
    expect(enumOptions({ options: ["AGM", "AR", 3] })).toEqual(["AGM", "AR"]);
  });
  it("gives none for other shapes", () => {
    expect(enumOptions(null)).toEqual([]);
    expect(enumOptions({ options: "AGM" })).toEqual([]);
  });
});
