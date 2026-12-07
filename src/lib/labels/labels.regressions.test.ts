import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { countNoun } from "./count-noun";
import { isCodeFileName } from "./is-code-file-name";
import { readableEnvelopeTitle } from "./readable-envelope-title";
import { readableFileName } from "./readable-file-name";

// Regression properties: lists said "1 documents", showed a machine code (or an unmasked ID number) as a file or envelope name.
const CREATED = new Date("2026-12-01T03:00:00Z");
const hexDigit = fc.constantFrom(..."0123456789abcdef".split(""));
const codeStem = fc.array(hexDigit, { minLength: 15, maxLength: 36 }).map((chars) => "7" + chars.join(""));
const nric = fc
  .tuple(fc.constantFrom("S", "T", "F", "G"), fc.stringMatching(/^[0-9]{7}$/), fc.constantFrom("A", "B", "Z"))
  .map(([a, d, z]) => a + d + z);
const plainName = fc.stringMatching(/^[A-Z][a-z]{3,9} [a-z]{3,9}$/);

describe("countNoun", () => {
  it("is singular for exactly one and plural for every other number, zero and negatives included", () => {
    fc.assert(
      fc.property(fc.integer({ min: -5, max: 1000 }), fc.constantFrom("document", "envelope", "file"), (count, noun) => {
        expect(countNoun(count, noun)).toBe(count + " " + noun + (count === 1 ? "" : "s"));
        expect(countNoun(count, "history entry", "history entries")).toBe(count + " " + (count === 1 ? "history entry" : "history entries"));
      }),
      { numRuns: 100 },
    );
  });
});

describe("readableFileName", () => {
  it("never shows a code name: it falls back to the upload name, or to category, company and date", () => {
    fc.assert(
      fc.property(codeStem, fc.constantFrom(".pdf", ".docx", ""), plainName, (stem, ext, original) => {
        const code = stem + ext;
        expect(isCodeFileName(code)).toBe(true);
        expect(readableFileName({ fileName: code, originalFileName: original, category: null, companyName: null, createdAt: CREATED })).toBe(original);
        const shown = readableFileName({ fileName: code, originalFileName: stem + ".pdf", category: "ACCOUNTS_PAYABLE", companyName: "Kopi Lane Holdings", createdAt: CREATED });
        expect(shown).toBe("Accounts payable · Kopi Lane Holdings · 1 Dec 2026");
      }),
      { numRuns: 60 },
    );
  });
  it("leaves a normal name exactly as stored", () => {
    fc.assert(
      fc.property(plainName, (name) => {
        expect(readableFileName({ fileName: name + ".pdf", category: "TAX", companyName: "Acme", createdAt: CREATED })).toBe(name + ".pdf");
      }),
      { numRuns: 60 },
    );
  });
});

describe("readableEnvelopeTitle", () => {
  it("a title that is a code or the placeholder reads as the first document, with any ID number masked", () => {
    fc.assert(
      fc.property(codeStem, nric, fc.integer({ min: 0, max: 4 }), (code, id, more) => {
        const docs = ["Loan " + id + ".pdf", ...Array.from({ length: more }, (_, i) => "Other " + i + ".pdf")];
        for (const title of [code, "New envelope"]) {
          const shown = readableEnvelopeTitle({ title, documentNames: docs, companyName: "Acme", createdAt: CREATED });
          expect(shown).not.toContain(id);
          expect(shown.startsWith("Loan " + id[0])).toBe(true);
          expect(shown.endsWith(more > 0 ? " and " + more + " more" : "")).toBe(true);
        }
      }),
      { numRuns: 80 },
    );
  });
  it("a real title is never replaced, and a code with no usable document still reads as words", () => {
    fc.assert(
      fc.property(plainName, codeStem, (title, code) => {
        expect(readableEnvelopeTitle({ title, documentNames: ["Other.pdf"], companyName: null, createdAt: CREATED })).toBe(title);
        expect(readableEnvelopeTitle({ title: code, documentNames: [], companyName: "Kopi Lane Holdings", createdAt: CREATED })).toBe("Envelope · Kopi Lane Holdings · 1 Dec 2026");
        expect(readableEnvelopeTitle({ title: "New envelope", documentNames: [], companyName: null, createdAt: CREATED })).toBe("New envelope");
      }),
      { numRuns: 60 },
    );
  });
});
