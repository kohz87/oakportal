import { describe, expect, it } from "vitest";
import { createOptionPresetSchema } from "./option-preset-schemas";

describe("option preset schemas", () => {
  it("name is trimmed and required", () => {
    expect(createOptionPresetSchema.parse({ name: "  Made up list  ", csv: "label\nA" }).name).toBe("Made up list");
    expect(createOptionPresetSchema.safeParse({ name: "   ", csv: "label\nA" }).success).toBe(false);
  });

  it("csv is required", () => {
    expect(createOptionPresetSchema.safeParse({ name: "List", csv: "" }).success).toBe(false);
  });

  it("name over 120 is refused", () => {
    expect(createOptionPresetSchema.safeParse({ name: "x".repeat(121), csv: "label\nA" }).success).toBe(false);
  });
});
