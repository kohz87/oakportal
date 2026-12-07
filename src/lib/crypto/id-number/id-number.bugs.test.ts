import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkNricFin } from "./check-nric-fin";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { isIdNumberKey } from "./is-id-number-key";
import { maskIdJson } from "./mask-id-json";
import { maskIdText } from "./mask-id-text";

// Bugs pinned here: NRIC/FIN numbers glued to file names or split by spaces were not masked (b4944852, 27c4f376); short ids
// were stored readable (313c3cd4); passports under ID keys were not masked (b956e217); the check letter was not enforced (86804eb5).
const digits7 = fc.stringMatching(/^[0-9]{7}$/);
const letter = fc.constantFrom(..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""));
const prefix = fc.constantFrom("S", "T", "F", "G", "M");
const gap = fc.constantFrom("", " ", "-", "\t");
const before = fc.constantFrom("", "NRIC_", "scan ", "id:", "(");
const after = fc.constantFrom("", ".pdf", " end", ")", ",");

describe("ID numbers in text (bug: glued and spaced numbers were not masked)", () => {
  it("never leaves the middle digits of an NRIC/FIN readable, wherever it sits and however it is spaced", () => {
    fc.assert(
      fc.property(prefix, digits7, letter, gap, gap, before, after, (p, d, l, g1, g2, b, a) => {
        const masked = maskIdText(b + p + g1 + d + g2 + l + a);
        expect(masked).toContain("••••");
        expect(masked).not.toMatch(/\d{4,}/);
        expect(masked).toContain(d.slice(-3) + l);
        expect(maskIdText(masked)).toBe(masked);
      }),
      { numRuns: 200 },
    );
  });

  it("changes nothing in text that holds no ID number", () => {
    fc.assert(fc.property(fc.stringMatching(/^[a-z ,.]{0,40}$/), (text) => {
 expect(maskIdText(text)).toBe(text);
 }), { numRuns: 100 });
  });
});

describe("short ID numbers (bug: a short number was stored in readable parts)", () => {
  it("gives no prefix or last four for a number of 8 characters or fewer, and the real ends for longer ones", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Z0-9]{1,20}$/), (value) => {
        if (value.length <= 8) {
          expect(idNumberLast4(value)).toBeNull();
          expect(idNumberPrefix(value)).toBeNull();
        } else {
          expect(idNumberLast4(value)).toBe(value.slice(-4));
          expect(idNumberPrefix(value)).toBe(value.charAt(0));
        }
      }),
      { numRuns: 200 },
    );
  });
});

describe("ID keys in JSON (bug: passports under an ID key were stored and shown whole)", () => {
  it("masks any value under an ID number key, whatever its shape, and masking twice changes nothing", () => {
    fc.assert(
      fc.property(fc.constantFrom("identificationNumber", "id_number", "nric", "passportNo", "identity-number"), fc.stringMatching(/^[A-Z][0-9]{7}[A-Z]$/), (key, value) => {
        const shown = maskIdJson({ [key]: value });
        expect(shown[key]).toBe(value.charAt(0) + "••••" + value.slice(-4));
        expect(maskIdJson(shown)).toEqual(shown);
      }),
      { numRuns: 100 },
    );
  });

  it("agrees across naming styles and never treats a describing or look-alike key as an ID key", () => {
    for (const [a, b, c] of [["idNumber", "id_number", "id-number"], ["passportNo", "passport_no", "passport-no"]] as const) {
      expect([isIdNumberKey(a), isIdNumberKey(b), isIdNumberKey(c)]).toEqual([true, true, true]);
    }
    for (const key of ["validNumber", "bidNumber", "idNumberLast4", "idNumberMasked", "idNumberHash", "paidNo"]) expect(isIdNumberKey(key)).toBe(false);
  });
});

describe("NRIC/FIN check letter (bug: any letter was accepted)", () => {
  it("accepts exactly one letter for every S, T, F or G number, and any letter for an M number", () => {
    fc.assert(
      fc.property(fc.constantFrom("S", "T", "F", "G"), digits7, (p, d) => {
        const accepted = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((l) => checkNricFin(p + d + l) !== null);
        expect(accepted).toHaveLength(1);
        expect(checkNricFin(p.toLowerCase() + " " + d + "-" + accepted[0])).toBe(p === "S" || p === "T" ? "NRIC" : "FIN");
      }),
      { numRuns: 100 },
    );
    fc.assert(fc.property(digits7, letter, (d, l) => {
 expect(checkNricFin("M" + d + l)).toBe("FIN");
 }), { numRuns: 50 });
  });
});
