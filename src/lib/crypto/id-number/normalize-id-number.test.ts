import { describe, expect, it } from "vitest";
import { normalizeIdNumber } from "./normalize-id-number";

describe("normalizeIdNumber", () => {
  it("upper-cases and strips spaces and dashes", () => {
    expect(normalizeIdNumber(" s 123-4567 d ")).toBe("S1234567D");
  });

  it("leaves a normalized value unchanged", () => {
    expect(normalizeIdNumber("T0123456J")).toBe("T0123456J");
  });
});
