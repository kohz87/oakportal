import { describe, expect, it } from "vitest";
import { restoreMaskedIdNumbers } from "./restore-masked-id-numbers";

describe("restoreMaskedIdNumbers", () => {
  it("puts the stored number back around a partial edit", () => {
    expect(restoreMaskedIdNumbers("Tan S••••345D Trading Pte", "Tan S8812345D Trading")).toBe("Tan S8812345D Trading Pte");
    expect(restoreMaskedIdNumbers("S••••345D", "S8812345D")).toBe("S8812345D");
  });

  it("restores every token, in a value with several numbers", () => {
    expect(restoreMaskedIdNumbers("S••••345D and G••••567X", "S8812345D and G1234567X")).toBe("S8812345D and G1234567X");
    expect(restoreMaskedIdNumbers("S••••345D, S••••345D", "S8812345D, S8812345D")).toBe("S8812345D, S8812345D");
  });

  it("restores a passport number after its label", () => {
    expect(restoreMaskedIdNumbers("Passport No: K••••567A (renewed)", "Passport No: K1234567A")).toBe("Passport No: K1234567A (renewed)");
  });

  it("keeps a value the person typed with no masked token", () => {
    expect(restoreMaskedIdNumbers("Harbourline Logistics", "Tan S8812345D Trading")).toBe("Harbourline Logistics");
    expect(restoreMaskedIdNumbers("Tan S1234567D", "Tan S8812345D")).toBe("Tan S1234567D");
  });

  it("refuses a token with no stored original, or one two different stored numbers share", () => {
    expect(() => restoreMaskedIdNumbers("S••••345D", null)).toThrow("Retype the ID number in full");
    expect(() => restoreMaskedIdNumbers("G••••567X", "S8812345D")).toThrow("Retype the ID number in full");
    expect(() => restoreMaskedIdNumbers("S••••567D", "S1234567D and S7654567D")).toThrow("Retype the ID number in full");
  });
});
