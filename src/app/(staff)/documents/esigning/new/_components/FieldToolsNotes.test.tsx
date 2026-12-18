import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FieldToolsNotes } from "./FieldToolsNotes";

describe("FieldToolsNotes", () => {
  it("shows each overlap and each server problem", () => {
    const html = renderToStaticMarkup(
      <FieldToolsNotes overlaps={[{ message: "Lease, page 1: some fields overlap." }]} problems={[{ code: "EMAIL_MISSING", message: "ZZ UX TEST Person needs an email." }]} />,
    );
    expect(html).toContain("Lease, page 1: some fields overlap.");
    expect(html).toContain("ZZ UX TEST Person needs an email.");
  });

  it("draws no empty card, also when the only problems are ones the tabs and chips show", () => {
    const problems = [
      { code: "SIGNATURE_MISSING", message: "ZZ UX TEST Person needs a signature field." },
      { code: "DOCUMENT_WITHOUT_SIGNER", message: "Annex.pdf needs a signature field." },
    ];
    expect(renderToStaticMarkup(<FieldToolsNotes overlaps={[]} problems={problems} />)).toBe("");
  });
});
