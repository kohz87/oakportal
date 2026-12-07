import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: () => "ref-1" }));

import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { errorToForm, GENERIC_FORM_ERROR } from "./error-to-form";

// Bug (f7a9bc99, 86804eb5): an unexpected error showed its raw text (a database message, a path) in a form.
describe("errorToForm", () => {
  it("never shows the text of an unexpected error, only the generic line and a reference", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9]{8,30}$/), (secret) => {
        const mapped = errorToForm(new Error("db: " + secret), "test");
        expect(mapped.known).toBe(false);
        expect(mapped.error).toBe(GENERIC_FORM_ERROR + " (Reference ref-1)");
        expect(mapped.error).not.toContain(secret);
      }),
    );
  });

  it("keeps the words of an error written for people, and a validation error keeps its field errors", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 40 }), fc.stringMatching(/^[a-z]{1,10}$/), (text, field) => {
        expect(errorToForm(new AppError(text, "BAD", 400), "t")).toMatchObject({ error: text, known: true, isValidation: false });
        const validation = errorToForm(new ValidationError(text, { [field]: [text] }), "t");
        expect(validation.fieldErrors[field]).toEqual([text]);
        expect(validation.isValidation).toBe(true);
        expect(errorToForm(new ConflictError(text), "t").known).toBe(true);
      }),
    );
  });
});
