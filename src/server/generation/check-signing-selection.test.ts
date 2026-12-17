import { describe, expect, it } from "vitest";
import { checkSigningSelection, type SigningSelectionRow } from "./check-signing-selection";

const row = (over: Partial<SigningSelectionRow>): SigningSelectionRow => ({
  title: "ZZ UX TEST Notice",
  status: "FINALIZED",
  companyId: "c1",
  companyName: "ZZ UX TEST Holdings Pte Ltd",
  ...over,
});

describe("checkSigningSelection", () => {
  it("needs at least one document", () => {
    expect(checkSigningSelection([])).toBe("Choose at least one document.");
  });

  it("accepts finalised documents of one company", () => {
    expect(checkSigningSelection([row({ title: "A" }), row({ title: "B" })])).toBeNull();
  });

  it("accepts finalised documents with no company", () => {
    expect(checkSigningSelection([row({ companyId: null, companyName: "" }), row({ companyId: null, companyName: "" })])).toBeNull();
  });

  it("refuses a draft and names it", () => {
    expect(checkSigningSelection([row({ title: "A" }), row({ title: "B", status: "DRAFT" })])).toBe(
      'Only finalized documents can be sent. These are not: "B" (draft).',
    );
  });

  it("refuses an archived document and names it", () => {
    expect(checkSigningSelection([row({ title: "A", status: "ARCHIVED" })])).toBe('Only finalized documents can be sent. These are not: "A" (archived).');
  });

  it("refuses documents of two companies and names them", () => {
    expect(checkSigningSelection([row({ companyId: "c1", companyName: "X" }), row({ companyId: "c2", companyName: "Y" })])).toBe(
      "An envelope is for one company. These belong to: X, Y.",
    );
  });

  it("refuses a company together with documents that have none", () => {
    expect(checkSigningSelection([row({ companyId: "c1", companyName: "X" }), row({ companyId: null, companyName: "" })])).toBe(
      "An envelope is for one company. These belong to: X, no company.",
    );
  });
});
