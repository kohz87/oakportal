import { describe, expect, it } from "vitest";
import { fieldPresetFor } from "./field-preset-for";

describe("fieldPresetFor", () => {
  it("gives the mockup default size for a signature", () => {
    const preset = fieldPresetFor("SIGNATURE");
    expect(preset.label).toBe("Signature");
    expect(preset.width).toBe(0.3);
    expect(preset.height).toBe(0.07);
  });

  it("names the date field Date signed and the name field Full name", () => {
    expect(fieldPresetFor("DATE_SIGNED").label).toBe("Date signed");
    expect(fieldPresetFor("NAME").label).toBe("Full name");
  });
});
