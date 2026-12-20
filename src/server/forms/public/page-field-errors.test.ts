import { publicOption } from "../../../../tests/helpers/public-option";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { pageFieldErrors } from "./page-field-errors";
import type { PublicFormField } from "./public-form-view";

function field(key: string, over: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: true,
    hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...over,
  };
}

describe("pageFieldErrors", () => {
  it("never marks a read-only question the person cannot correct", () => {
    const fixed = field("r", { type: "DROPDOWN", isRequired: false, isReadOnly: true, options: [publicOption("Yes")] });
    expect(pageFieldErrors([fixed], { r: "Maybe" }, [])).toEqual({});
  });
  it("counts a read-only question with its default, so a question that depends on it is asked", () => {
    const fixed = field("r", { isRequired: false, isReadOnly: true, validation: readFieldValidation({ defaultValue: "Yes" }) });
    const shown = field("d", { condition: { fieldKey: "r", equals: "Yes" } });
    expect(pageFieldErrors([fixed, shown], {}, [])).toEqual({ d: "This question is required." });
  });
  it("flags an unanswered required question", () => {
    expect(pageFieldErrors([field("a"), field("b")], { a: "x" }, [])).toEqual({ b: "This question is required." });
  });
  it("flags a choice that is not on the list", () => {
    const pick = field("c", { type: "DROPDOWN", options: [publicOption("Yes")] });
    expect(pageFieldErrors([pick], { c: "Maybe" }, [])).toEqual({ c: "Choose one of the options." });
  });
  it("counts a file kept on the draft as answered", () => {
    expect(pageFieldErrors([field("f", { type: "FILE_UPLOAD" })], {}, ["f"])).toEqual({});
  });
  it("still asks for a required question whose condition is met", () => {
    const shown = field("d", { condition: { fieldKey: "a", equals: "yes" } });
    expect(pageFieldErrors([field("a"), shown], { a: "yes" }, [])).toEqual({ d: "This question is required." });
    expect(pageFieldErrors([field("a"), shown], { a: "no" }, [])).toEqual({});
  });
  it("counts an ID number kept encrypted on the draft as answered", () => {
    const id = field("n", { isIdNumber: true });
    expect(pageFieldErrors([id, field("a")], { n: { masked: "****567D", encrypted: "x" } }, [])).toEqual({ a: "This question is required." });
  });
  it("lets a rule see an ID number kept on the draft", () => {
    const id = field("n", { isIdNumber: true });
    const after = field("d", { condition: { fieldKey: "n", operator: "not_empty" } });
    expect(pageFieldErrors([id, after], { n: { masked: "****567D", encrypted: "x" } }, [])).toEqual({ d: "This question is required." });
  });
  it("still knows a kept ID-number question is hidden when a rule asks whether it is shown", () => {
    const id = field("n", { isIdNumber: true, condition: { fieldKey: "a", equals: "yes" } });
    const after = field("d", { condition: { fieldKey: "n", operator: "is_visible" } });
    expect(pageFieldErrors([field("a"), id, after], { a: "no", n: { masked: "****567D", encrypted: "x" } }, [])).toEqual({});
  });
  it("marks a wrong optional answer with its format reason, and one the validator cannot flag with a plain line", () => {
    const email = field("email", { isRequired: false });
    const kept = field("note", { isRequired: false });
    expect(pageFieldErrors([email, kept], { email: "mei@" }, [], ["email"])).toEqual({ email: "Enter a valid email address." });
    expect(pageFieldErrors([email, kept], {}, [], ["note"])).toEqual({ note: "Check this answer and enter it again." });
    const typed = field("when", { type: "DATE", isRequired: false });
    expect(pageFieldErrors([typed], { when: "tomorrow" }, [], ["when"]).when).toBeDefined();
    expect(pageFieldErrors([email, kept], {}, [], [])).toEqual({});
  });
  it("marks a wrong ID number even though the stored one was cleared, and never counts a stored one for it", () => {
    const id = field("n", { isIdNumber: true, isRequired: false });
    expect(pageFieldErrors([id], {}, [], ["n"])).toEqual({ n: "This ID number was not valid. Enter it again." });
    expect(pageFieldErrors([id], { n: { masked: "****567D", encrypted: "x" } }, [], ["n"]).n).toBe("This ID number was not valid. Enter it again.");
  });
  it("marks a rejected file question with the upload reason, and onlyBad leaves the empty required ones unmarked", () => {
    const file = field("f", { type: "FILE_UPLOAD" });
    const lines = pageFieldErrors([field("a"), file, field("email", { isRequired: false })], { email: "mei@" }, [], ["f", "email"], true);
    expect(lines).toEqual({ f: "Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB.", email: "Enter a valid email address." });
  });
  it("is empty when everything is fine", () => {
    expect(pageFieldErrors([field("a")], { a: "ok" }, [])).toEqual({});
  });
  it("names the question's own types and size for a refused file, and the count limit when several files are allowed", () => {
    const one = field("f", { type: "FILE_UPLOAD", validation: readFieldValidation({ maxFileSizeMb: 10, allowedMimeTypes: ["application/pdf"] }) });
    expect(pageFieldErrors([one], {}, [], ["f"])).toEqual({ f: "Upload a PDF file under 10 MB." });
    const many = field("f", { type: "FILE_UPLOAD", validation: readFieldValidation({ allowMultipleFiles: true }) });
    expect(pageFieldErrors([many], {}, [], ["f"]).f).toBe("Upload a PDF, PNG, JPEG, DOCX or XLSX under 25 MB. You can add up to 10 files here.");
  });
});
