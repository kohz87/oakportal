import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { checkNricFin } from "./check-nric-fin";
import { idNumberLast4 } from "./id-number-last4";
import { idNumberPrefix } from "./id-number-prefix";
import { maskIdNumber } from "./mask-id-number";
import { maskIdText } from "./mask-id-text";
import { maskIdValue } from "./mask-id-value";
import { normalizeIdNumber } from "./normalize-id-number";

// An ID number is never shown in full: at most its first character and its last four.
const BULLETS = "••••";
const idLike = fc.string({ maxLength: 20, unit: fc.constantFrom("S", "T", "F", "G", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "A", "z", " ", "-", "•") });
const nricArb = fc.tuple(fc.constantFrom("S", "T", "F", "G"), fc.stringMatching(/^[0-9]{7}$/), fc.constantFrom(..."ABCDEFGHIJKLMNPQRTUWXZ".split("")));

describe("ID number masking", () => {
  it("shows at most five characters of the number: the first one and the last four", () => {
    fc.assert(
      fc.property(idLike, (v) => {
        const masked = maskIdValue(v);
        if (v.trim() === "" || /^[^•]?••••[^•]{0,4}$/.test(v.trim())) return;
        expect(masked.length).toBeLessThanOrEqual(1 + BULLETS.length + 4);
        expect(masked.includes(BULLETS)).toBe(true);
      }),
      { numRuns: 500 },
    );
  });

  it("masking twice changes nothing", () => {
    fc.assert(
      fc.property(idLike, (v) => {
        expect(maskIdValue(maskIdValue(v))).toBe(maskIdValue(v));
      }),
      { numRuns: 500 },
    );
  });

  it("a real number that has a bullet character somewhere is still masked", () => {
    // Counterexample found: any value containing a bullet used to be returned as it was typed.
    expect(maskIdValue("S1234567D•")).not.toContain("1234567");
    expect(maskIdValue("•S1234567D")).not.toContain("1234567");
    expect(maskIdValue("S••••567D")).toBe("S••••567D");
  });

  it("a number of eight characters or fewer shows only the bare mask", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Z0-9]{1,8}$/), (v) => {
        expect(maskIdValue(v)).toBe(BULLETS);
        expect(idNumberLast4(v)).toBeNull();
        expect(idNumberPrefix(v)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });

  it("prefix and last four are null exactly when the normalised number is shorter than nine characters", () => {
    fc.assert(
      fc.property(idLike, (v) => {
        const long = normalizeIdNumber(v).length >= 9;
        expect(idNumberPrefix(v) !== null).toBe(long);
        expect(idNumberLast4(v) !== null).toBe(long);
      }),
      { numRuns: 300 },
    );
  });

  it("maskIdNumber says nothing when no number is recorded", () => {
    fc.assert(fc.property(fc.option(fc.string(), { nil: null }), fc.option(fc.string(), { nil: null }), (p, l) => {
      expect(maskIdNumber(p, l, false)).toBeNull();
    }), { numRuns: 100 });
  });

  it("normalising is idempotent and ignores case, spaces and dashes", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20 }), (v) => {
        expect(normalizeIdNumber(normalizeIdNumber(v))).toBe(normalizeIdNumber(v));
        expect(normalizeIdNumber(v)).toBe(normalizeIdNumber(v.toLowerCase().replace(/(.)/g, "$1 ")));
      }),
      { numRuns: 200 },
    );
  });
});

describe("masking inside text", () => {
  it("leaves no NRIC or FIN in the text, however it is written, and masking twice changes nothing", () => {
    fc.assert(
      fc.property(nricArb, fc.constantFrom("", " ", "-"), fc.string({ maxLength: 12, unit: fc.constantFrom("a", " ", ".", ":") }), (parts, sep, filler) => {
        const [prefix, digits, letter] = parts;
        const raw = prefix + sep + digits + sep + letter;
        const text = "Name " + filler + " ID " + raw + " end";
        const masked = maskIdText(text);
        expect(masked).not.toContain(digits);
        expect(masked).toContain(BULLETS);
        expect(maskIdText(masked)).toBe(masked);
      }),
      { numRuns: 300 },
    );
  });

  it("text without any number is returned as it is", () => {
    fc.assert(fc.property(fc.stringMatching(/^[a-z ,.]{0,40}$/), (t) => {
      expect(maskIdText(t)).toBe(t);
    }), { numRuns: 100 });
  });
});

describe("checkNricFin", () => {
  it("for any seven digits exactly one check letter is right for each series, and it is the same answer in lower case and with spaces", () => {
    fc.assert(
      fc.property(fc.constantFrom("S", "T", "F", "G"), fc.stringMatching(/^[0-9]{7}$/), (prefix, digits) => {
        const right = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((l) => checkNricFin(prefix + digits + l) !== null);
        expect(right.length).toBe(1);
        const kind = prefix === "S" || prefix === "T" ? "NRIC" : "FIN";
        expect(checkNricFin(prefix + digits + right[0])).toBe(kind);
        expect(checkNricFin((prefix + " " + digits + "-" + right[0]).toLowerCase())).toBe(kind);
      }),
      { numRuns: 300 },
    );
  });

  it("refuses anything that is not seven digits between a series letter and a check letter", () => {
    for (const bad of ["", "S123456D", "S12345678D", "X1234567D", "S1234567", "1234567D", "S1234567DD"]) expect(checkNricFin(bad)).toBeNull();
  });
});
