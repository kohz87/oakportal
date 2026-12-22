import { describe, expect, it } from "vitest";
import fc from "fast-check";
import type { AnswerField } from "@/server/forms/answer-types";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { checkSignatureAnswer } from "@/server/forms/check-signature-answer";
import { serializeChoiceEntry } from "@/server/forms/choices/serialize-choice-entry";
import { answersForReview, type ReviewField } from "./answers-for-review";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ".split("");
// NRIC or FIN shaped: a prefix letter, seven digits, a check letter.
const nricArb = fc.tuple(fc.constantFrom("S", "T", "F", "G", "M"), fc.integer({ min: 1000000, max: 9999999 }), fc.constantFrom(...LETTERS)).map(([p, d, s]) => p + d + s);

const field = (key: string, type: AnswerField["type"], over: Partial<ReviewField> = {}): ReviewField => ({
  key,
  type,
  label: key,
  isRequired: false,
  choices: [],
  mapTo: null,
  isIdNumber: false,
  condition: null,
  ...over,
});

describe("answersForReview: an ID number never reaches the model unmasked (property)", () => {
  it("free text with an ID number in it is masked", () => {
    fc.assert(
      fc.property(nricArb, (nric) => {
        const out = answersForReview([field("note", "LONG_TEXT")], { note: "Director is " + nric + " per the form" });
        expect(JSON.stringify(out)).not.toContain(nric);
      }),
    );
  });

  it("an ID field stored as a masked pair shows only the mask and never the encrypted half", () => {
    fc.assert(
      fc.property(nricArb, fc.string({ minLength: 8, maxLength: 40 }), (nric, cipher) => {
        const stored = { masked: nric[0] + "••••" + nric.slice(-4), encrypted: "ENC:" + cipher + nric };
        const out = answersForReview([field("id", "SHORT_TEXT", { isIdNumber: true })], { id: stored });
        const text = JSON.stringify(out);
        expect(text).toContain(stored.masked);
        expect(text).not.toContain("ENC:");
        expect(text).not.toContain(nric);
      }),
    );
  });

  it("a legacy raw ID value in an ID field is masked too", () => {
    fc.assert(
      fc.property(nricArb, (nric) => {
        const out = answersForReview([field("id", "SHORT_TEXT", { isIdNumber: true })], { id: nric });
        expect(JSON.stringify(out)).not.toContain(nric);
      }),
    );
  });

  it("a drawn signature, as the form stores it, is only 'Provided'", () => {
    const rgba = new Uint8Array(20 * 20 * 4);
    for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
    const stored = checkSignatureAnswer("data:image/png;base64," + Buffer.from(encodeRgbaPng(20, 20, rgba)).toString("base64"), true).value;
    const out = answersForReview([field("s", "SIGNATURE")], { s: stored });
    expect(out.map((entry) => entry.value)).toEqual(["Provided"]);
    expect(JSON.stringify(out)).not.toContain("base64");
  });

  it("image data in any other field is only 'Provided' too", () => {
    const out = answersForReview([field("note", "LONG_TEXT")], { note: "data:image/png;base64,iVBORw0KGgoAAAA" });
    expect(out.map((entry) => entry.value)).toEqual(["Provided"]);
  });

  it("layout fields and file uploads are dropped, and a signature is shown as provided", () => {
    const out = answersForReview(
      [field("p", "PARAGRAPH"), field("h", "HTML"), field("u", "FILE_UPLOAD"), field("s", "SIGNATURE")],
      { p: "ZZ para", h: "<b>ZZ</b>", u: ["file_ZZ"], s: { provided: true, encrypted: "ZZ" } },
    );
    expect(out.map((entry) => entry.key)).toEqual(["s"]);
    expect(out[0]!.value).toBe("Provided");
  });
});

const OPTIONS = {
  choices: [
    { value: "opt_one", label: "ZZ Local company" },
    { value: "opt_two", label: "ZZ Partnership", childOptions: [{ value: "opt_two_a", label: "ZZ Limited partnership" }] },
    { value: "other", label: "ZZ Other", allowTextInput: true },
  ],
};
const pick = (value: string, detailText = "", children: string[] = []) =>
  serializeChoiceEntry({ value, detailText, children: children.map((child) => ({ value: child, detailText: "", children: [] })) });

describe("answersForReview: choices and rows are given in the words the response page shows", () => {
  it("keeps Other text, nested picks and rows, with choice labels instead of codes", () => {
    const out = answersForReview(
      [field("one", "SINGLE_CHOICE", { options: OPTIONS }), field("many", "MULTIPLE_CHOICE", { options: OPTIONS }), field("rows", "SHORT_TEXT")],
      {
        one: pick("other", "ZZ Foreign branch"),
        many: [pick("opt_one"), pick("opt_two", "", ["opt_two_a"])],
        rows: [{ fullName: "ZZ Tan", role: "director" }],
      },
    );
    const text = JSON.stringify(out);
    expect(out.map((entry) => entry.key)).toEqual(["one", "many", "rows"]);
    expect(text).toContain("ZZ Other (ZZ Foreign branch)");
    expect(text).toContain("ZZ Local company");
    expect(text).toContain("ZZ Partnership (ZZ Limited partnership)");
    expect(text).toContain("Full name: ZZ Tan");
    expect(text).not.toContain("opt_");
    expect(text).not.toContain("encrypted");
  });

  it("an ID number in Other text or in a row cell never reaches the model (property)", () => {
    fc.assert(
      fc.property(nricArb, fc.string({ minLength: 8, maxLength: 20 }), (nric, cipher) => {
        const out = answersForReview([field("one", "SINGLE_CHOICE", { options: OPTIONS }), field("rows", "SHORT_TEXT")], {
          one: pick("other", "ZZ holder " + nric),
          rows: [{ note: nric, passportNumber: "K" + nric.slice(1), idNumber: { masked: "S••••567A", encrypted: "ENC:" + cipher } }],
        });
        const text = JSON.stringify(out);
        expect(text).not.toContain(nric);
        expect(text).not.toContain("K" + nric.slice(1));
        expect(text).not.toContain("ENC:");
        expect(text).toContain("S••••567A");
      }),
    );
  });

  it("a drawn signature inside a list of rows is not printed", () => {
    const out = answersForReview([field("rows", "SHORT_TEXT")], { rows: [{ fullName: "ZZ Tan", signature: "data:image/png;base64,iVBORw0KGgoAAAA" }] });
    expect(JSON.stringify(out)).not.toContain("base64");
  });

  it("keeps a bare number", () => {
    expect(answersForReview([field("n", "SHORT_TEXT")], { n: 7 }).map((entry) => entry.value)).toEqual(["7"]);
  });
});
