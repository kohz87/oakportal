import { describe, expect, it } from "vitest";
import { areCompanyNamesSimilar } from "./are-company-names-similar";
import { canonicalizeCompanyName } from "./canonicalize-company-name";
import { classifyCompanyNameMatch } from "./classify-company-name-match";
import { requiresCompanyNameReview } from "./requires-company-name-review";

// Ported from Oakcloud's matching tests. The made-up names ZZUXTEST and ZZUXOAK stand for the real ones, so the rules are tested
// on the same shapes without any real company name.
const map = (text: string) => text.replace(/ABA CON/g, "ZZUX TEST").replace(/ABACON/g, "ZZUXTEST").replace(/ABACO /g, "ZZUXTES ").replace(/OAKTREE/g, "ZZUXOAK");
const BASE = map("ABACON CONSULTING PTE. LTD.");
const OAK = map("OAKTREE ACCOUNTING & CORPORATE SOLUTIONS PTE. LTD.");

describe("company name matching (ported from Oakcloud)", () => {
  describe("identical after the registry's normalisation", () => {
    it.each([
      "ABACON CONSULTING", "THE ABACON CONSULTING", "ABACON-CONSULTING", "ABACON CONSULTING SINGAPORE", "ABACON CONSULTING SG",
      "ABACON CONSULTING GROUP", "ABACON CONSULTING INTERNATIONAL", "ABACON CONSULTING ASIA", "ABACONCONSULTING", "ABA CON CONSULTING",
      "ABACON SINGAPORE CONSULTING", "SINGAPORE ABACON CONSULTING", "ABACON S'PORE CONSULTING", "ABACON CONSULTING GROUP INTERNATIONAL",
      "ABACON CONSULTING INTERNATIONAL GROUP", "ABACON CONSULTING SINGAPORE GROUP", "ABACON CONSULTING GROUP SINGAPORE",
      "ABACON CONSULTING WORLDWIDE", "ABACON CONSULTING HOLDING", "ABACON CONSULTING HOLDINGS", "ABACON CONSULTING PARTNERS",
      "ABACON CONSULTING TRADING", "ABACON CONSULTING ASIA PACIFIC", "ABACON CONSULTING.COM", "ABACON CONSULTING INTL",
      "ABACON CONSULTING CORP", "ABACON CONSULTING CO",
    ])("%s is identical to the base name", (proposed) => {
      expect(classifyCompanyNameMatch(map(proposed), BASE)).toBe("IDENTICAL");
    });

    it.each([
      "OAKTREE ACCOUNTING & CORPORATE SOLUTION", "OAKTREE ACCOUNTINGS & CORPORATE SOLUTIONS", "OAKTREE ACCOUNTING & CORPORATE SOLUTION'S",
      "OAKTREE ACCOUNTING AND CORPORATE SOLUTION", "OAKTREE ACCOUNTING & CORPORATE SOLUTION SINGAPORE",
      "OAKTREE ACCOUNTING & CORPORATE SOLUTIONS GROUP", "OAKTREE ACCOUNTING & CORPORATE SOLUTIONS INTL", "OAKTREE ACCOUNTING & CORPORATE SOLUTIONS SG",
    ])("%s is identical to the second base name", (proposed) => {
      expect(classifyCompanyNameMatch(map(proposed), OAK)).toBe("IDENTICAL");
    });
  });

  describe("similar names: one word swapped within its family", () => {
    it.each(["ABACON CONSULTANT", "ABACON CONSULTANCY", "ABACON CONSULTATION", "ABACON CONSULTATIONS", "ABACON CONSULTANTS", "ABACON CONSULTANCIES"])(
      "%s is a similar-name warning",
      (proposed) => {
        expect(classifyCompanyNameMatch(map(proposed), BASE)).toBe("SIMILAR_WARNING");
        expect(areCompanyNamesSimilar(map(proposed), BASE)).toBe(true);
      },
    );
  });

  describe("names that are not a match stay unflagged", () => {
    it.each([
      "ABACON CONSULTINGS", "ABACON CONSULTING GLOBAL", "ABACON CONSULTIN", "ABACON CONSULTINGG", "ABACON CONSULTANG", "ABACON CONSUTLING",
      "ABACON KONSULTING", "MY ABACON CONSULTING", "ABACON DIGITAL CONSULTING", "ABACON CONSULTING SOLUTIONS", "CONSULTING ABACON",
      "ABACO CONSULTING", "ABACON CONSULTING SERVICES", "ABACON ADVISORY", "ABACON CONSULTING XYZ", "ABACON CONSULT", "ABACON CONSULTS",
      "ABACON CONSULTED", "ABACON CONSULTATIVE", "ABACONS CONSULTING", "ABACON'S CONSULTING", "ABACONS CONSULTINGS", "ABACON CONSULTING(S)",
      "ABACON CONSULTANT SERVICES", "ABACON DIGITAL CONSULTANT", "MY ABACON CONSULTANT", "CONSULTANT ABACON", "ABACON GROUP CONSULTING",
      "ABACON INTERNATIONAL CONSULTING", "ABACON CONSULTING APAC", "ABACON CONSULTING HLDGS", "ABACON CONSULTING ASSOC", "ABACON CONSULTING SGP",
      "ABACON CONSULTING WW", "ABACON SG CONSULTING", "SG ABACON CONSULTING", "ABACON WORLDWIDE CONSULTING",
    ])("%s does not match the base name", (proposed) => {
      expect(classifyCompanyNameMatch(map(proposed), BASE)).toBeNull();
    });

    it.each([
      "OAKTREES ACCOUNTING & CORPORATE SOLUTIONS", "OAKTREE ACCOUNTING & CORPORATES SOLUTIONS", "OAKTREE ACCOUNTING & CORPORATE SOLUTIONSS",
      "OAKTREE ACCOUNTING & CORPORATE SOLUTONS", "OAKTREE ACCOUNTING & CORPORATE SOLUTIONS GLOBAL",
    ])("%s does not match the second base name", (proposed) => {
      expect(classifyCompanyNameMatch(map(proposed), OAK)).toBeNull();
    });
  });

  it("keeps SG terminal-only, and ignores literal SINGAPORE wherever it stands", () => {
    const key = (value: string) => canonicalizeCompanyName(map(value)).identicalKey;
    expect(key("ABACON CONSULTING SG")).toBe(key("ABACON CONSULTING PTE. LTD."));
    expect(key("ABACON SG CONSULTING")).not.toBe(key("ABACON CONSULTING PTE. LTD."));
    expect(key("ABACON SINGAPORE CONSULTING")).toBe(key("ABACON CONSULTING PTE. LTD."));
  });

  it("strips ignored endings again and again", () => {
    const key = (value: string) => canonicalizeCompanyName(map(value)).identicalKey;
    expect(key("ABACON CONSULTING GROUP INTERNATIONAL")).toBe(key("ABACON CONSULTING PTE. LTD."));
    expect(key("ABACON CONSULTING INTERNATIONAL GROUP")).toBe(key("ABACON CONSULTING PTE. LTD."));
  });

  it("does not use generic trailing-s or typo rules", () => {
    const key = (value: string) => canonicalizeCompanyName(map(value)).identicalKey;
    expect(key("ABACONS CONSULTING")).not.toBe(key("ABACON CONSULTING"));
    expect(key("ABACON CONSULTINGS")).not.toBe(key("ABACON CONSULTING"));
    expect(areCompanyNamesSimilar(map("ABACON CONSULTANG"), BASE)).toBe(false);
  });

  it("sends a name with a restricted word to review, and only that word", () => {
    expect(requiresCompanyNameReview("ZZUXTEST INC")).toBe(true);
    expect(requiresCompanyNameReview("ZZUXTEST INCORPORATED")).toBe(false);
  });
});
