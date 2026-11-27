import { describe, expect, it } from "vitest";
import { maskIdNumbers } from "./mask-id-numbers";

describe("maskIdNumbers", () => {
  it.each(["S1234567D", "T7654321J", "F1234567N", "G1234567P", "M1234567K"])("masks the ID number %s", (value) => {
    const out = maskIdNumbers("Director " + value + " signed.");
    expect(out).not.toContain(value);
    expect(out).toBe("Director [ID] signed.");
  });

  it("masks lower-case ID numbers", () => {
    expect(maskIdNumbers("nric s1234567d")).toBe("nric [ID]");
  });

  it("masks a passport number only after a passport label", () => {
    expect(maskIdNumbers("Passport No: K1234567")).toBe("Passport No: [ID]");
    expect(maskIdNumbers("passport number E7654321 issued")).toBe("passport number [ID] issued");
    expect(maskIdNumbers("Passport: ABCDEF")).toBe("Passport: ABCDEF");
  });

  it("leaves UENs, postal codes, SSIC codes and dates alone", () => {
    const text = "UEN 201912345K and T08LL1234A, postal 049483, SSIC 62011, dated 25 Nov 2026";
    expect(maskIdNumbers(text)).toBe(text);
  });

  it.each([
    ["NRIC_S1234567A.pdf", "NRIC_[ID].pdf"],
    ["S1234567A_passport.pdf", "[ID]_passport.pdf"],
    ["JohnTanS1234567A.pdf", "JohnTan[ID].pdf"],
    ["s1234567a-scan.png", "[ID]-scan.png"],
    ["S 1234567 A.pdf", "[ID].pdf"],
    ["id-S1234567-A.pdf", "id-[ID].pdf"],
  ])("masks %s inside a file name", (name, expected) => {
    expect(maskIdNumbers(name)).toBe(expected);
  });

  it("does not mask UENs, invoice numbers or longer digit runs", () => {
    for (const text of ["Invoice 2026.pdf", "UEN 201912345K.pdf", "T12345678A", "INV-2026-0042", "Ref S12345678A"]) {
      expect(maskIdNumbers(text)).toBe(text);
    }
  });

  it("returns text without ID numbers unchanged", () => {
    const text = "Company name: Harbourline Logistics Pte. Ltd.";
    expect(maskIdNumbers(text)).toBe(text);
  });
});
