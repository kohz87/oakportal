import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isNricFinLabel } from "./is-nric-fin-label";

// Bugs (f9297639, 29fa700c): a bare "IC" inside another word made a question an ID-number field; passport-only and generic ID
// questions must not get the check letter.
const around = fc.constantFrom("", "Please enter ", "Your ", "Director ");
const tail = fc.constantFrom("", " number", " (as on card)", ":");

describe("isNricFinLabel", () => {
  it("is true when a whole word names NRIC, FIN, UIN, IC or an identity card, in any case and key style", () => {
    fc.assert(
      fc.property(around, fc.constantFrom("NRIC", "nric", "FIN", "uin", "IC", "ic", "I/C", "I.C.", "identity card", "Identity Card"), tail, (a, word, t) => {
        expect(isNricFinLabel(a + word + t)).toBe(true);
      }),
    );
    expect(isNricFinLabel(null, "director_nric")).toBe(true);
    expect(isNricFinLabel(null, "fin-number")).toBe(true);
  });

  it("is false when the letters only sit inside another word, or the label names a passport or a generic ID", () => {
    fc.assert(
      fc.property(around, fc.constantFrom("Medical", "Public", "Topic", "Finance", "Fine", "Officer", "Logic", "Basic", "Passport number", "Passport", "ID number", "Identification"), tail, (a, word, t) => {
        expect(isNricFinLabel(a + word + t)).toBe(false);
      }),
    );
  });
});
