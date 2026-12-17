import { describe, expect, it } from "vitest";
import { fieldProblemText } from "./field-problem-text";

const entry = { name: "Director signature", where: "Page 2", documentName: "ZZ UX TEST terms.pdf" };

describe("fieldProblemText", () => {
  it("names the signature or initials box that still has to be filled, and where it is", () => {
    expect(fieldProblemText("signature", entry)).toBe('Sign "Director signature" on page 2 of ZZ UX TEST terms.pdf.');
    expect(fieldProblemText("initials", entry)).toBe('Add your initials to "Director signature" on page 2 of ZZ UX TEST terms.pdf.');
  });
});
