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

  it("returns text without ID numbers unchanged", () => {
    const text = "Company name: Harbourline Logistics Pte. Ltd.";
    expect(maskIdNumbers(text)).toBe(text);
  });
});
