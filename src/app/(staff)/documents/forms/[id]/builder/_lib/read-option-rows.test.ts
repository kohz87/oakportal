import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { readOptionRows } from "./read-option-rows";

describe("readOptionRows", () => {
  it("reads the posted JSON", () => {
    expect(readOptionRows('[{"label":"A"}]')).toEqual([{ label: "A" }]);
  });

  it("bad JSON is a plain error, not a crash", () => {
    expect(() => readOptionRows("{nope")).toThrow(ValidationError);
  });
});
