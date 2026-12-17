import { describe, expect, it } from "vitest";
import { maskKnownIdNumbers } from "./mask-known-id-numbers";

// Made-up numbers only.
describe("maskKnownIdNumbers", () => {
  const known = [{ prefix: "K", last4: "5678" }];

  it("masks a number on record that has no label, once", () => {
    const masked = maskKnownIdNumbers("ZZ UX TEST Fay K12345678, of Singapore", known);
    expect(masked).toBe("ZZ UX TEST Fay K\u2022\u2022\u2022\u20225678, of Singapore");
    expect(maskKnownIdNumbers(masked, known)).toBe(masked);
  });

  it("leaves other words and numbers alone", () => {
    expect(maskKnownIdNumbers("Kitchen 345678 M12345678 K5678", known)).toBe("Kitchen 345678 M12345678 K5678");
  });
});
