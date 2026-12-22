import { describe, expect, it } from "vitest";
import { getRegisterStartPattern } from "./get-register-start-pattern";

const passes = (typed: string, registered: string) => new RegExp(getRegisterStartPattern(typed) ?? "$^").test(registered.toUpperCase());

describe("getRegisterStartPattern", () => {
  it("lets through a row that starts with the key's first two letters, or with what comes off the front of a name", () => {
    for (const row of ["KK SERVICES PTE. LTD.", "K-K SERVICES", "THE KK SERVICES", "SINGAPORE KK", "S'PORE KK", "THE SINGAPORE KK", "S'PORE THE KK", "S ' PORE KK", "& SERVICES", "K SINGAPORE SERVICES", "K & K"]) {
      expect(passes("KK Services", row), row).toBe(true);
    }
  });

  it("reads an accented letter as its plain letter, and keeps THE or SINGAPORE alone from letting a row through", () => {
    expect(passes("Cafe Latte", "CAFÉ LATTE PTE. LTD.")).toBe(true);
    expect(passes("Ekk", "ÉKK PTE. LTD.")).toBe(true);
    expect(passes("KK Services", "THE ZENITH PTE. LTD.")).toBe(false);
    expect(passes("KK Services", "SINGAPORE ZENITH PTE. LTD.")).toBe(false);
  });

  it("keeps out a row whose first two letters cannot match, such as the many S and T names", () => {
    for (const row of ["SILVER OAK CONSULTING", "TAN GLOBAL", "KA SERVICES", "XKK SERVICES", "ZENITH"]) expect(passes("KK Services", row), row).toBe(false);
    expect(passes("Harbourline Trading", "SILVER OAK PTE. LTD.")).toBe(false);
    expect(passes("Harbourline Trading", "HARBOUR PTE. LTD.")).toBe(true);
  });

  it("needs only the one character for a key of one character", () => {
    expect(passes("Q", "Q9 HOLDINGS")).toBe(true);
    expect(passes("Q", "R9 HOLDINGS")).toBe(false);
  });

  it("has no pattern for a name of only ignored words", () => {
    expect(getRegisterStartPattern("Holdings Pte Ltd")).toBeNull();
  });
});
