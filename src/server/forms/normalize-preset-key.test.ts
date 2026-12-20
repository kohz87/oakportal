import { describe, expect, it } from "vitest";
import { normalizePresetKey } from "./normalize-preset-key";

describe("normalizePresetKey", () => {
  it("trims and lowercases", () => {
    expect(normalizePresetKey("  Made Up  ")).toBe("made up");
  });

  it("collapses spaces and underscores", () => {
    expect(normalizePresetKey("Made__Up   List")).toBe("made up list");
  });

  it('matches an imported key like "ssic 2025"', () => {
    expect(normalizePresetKey("SSIC_2025")).toBe("ssic 2025");
  });
});
