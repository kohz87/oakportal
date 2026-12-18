import { describe, expect, it } from "vitest";
import { ssicOptionLabel } from "./ssic-option-label";

describe("ssicOptionLabel", () => {
  it("joins the code and the description with a middle dot", () => {
    expect(ssicOptionLabel({ code: "62011", description: "Software development" })).toBe("62011 · Software development");
  });
});
