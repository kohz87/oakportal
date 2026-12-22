import { describe, expect, it } from "vitest";
import { placementNotice } from "./placement-notice";

describe("placementNotice", () => {
  it("AI placed one field (singular) and reports it", () => {
    expect(placementNotice({ kind: "AI", count: 1, stillMissing: false, unreadable: [] })).toBe(
      "Placed 1 field; check it before sending.",
    );
  });

  it("AI placed several fields (plural)", () => {
    expect(placementNotice({ kind: "AI", count: 4, stillMissing: false, unreadable: [] })).toBe(
      "Placed 4 fields; check them before sending.",
    );
  });

  it("AI with signers still missing and unreadable documents adds both lines", () => {
    const text = placementNotice({ kind: "AI", count: 2, stillMissing: true, unreadable: ["Scan A.pdf", "Scan B.pdf"] });
    expect(text).toContain("Placed 2 fields; check them before sending.");
    expect(text).toContain("Some signers or documents still need a signature field.");
    expect(text).toContain("No readable text in Scan A.pdf, Scan B.pdf: place those fields yourself.");
  });

  it("several connectors and none the default", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "NEEDS_DEFAULT", count: 2 })).toBe(
      "More than one AI connector is switched on and none is the default, so the standard placement was used. In Setup › Connectors, open the one to use and choose Make default. Placed 2 fields; check them before sending.",
    );
  });

  it("signature blocks of the documents, with who is left to choose", () => {
    expect(placementNotice({ kind: "BLOCKS", count: 2, unassigned: [] })).toBe("Placed 2 fields on the signature blocks of the documents; check them before sending.");
    expect(placementNotice({ kind: "BLOCKS", count: 0, unassigned: ["ZZ Tan, Director"] })).toBe("No fields were added to the signature blocks of the documents. Choose who signs for: ZZ Tan, Director.");
  });

  it("no connector", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "NOT_SET_UP", count: 1 })).toBe(
      "No AI connector is set up, so the standard placement was used. Placed 1 field; check it before sending.",
    );
    expect(placementNotice({ kind: "FALLBACK", reason: "NOT_SET_UP", count: 3 })).toBe(
      "No AI connector is set up, so the standard placement was used. Placed 3 fields; check them before sending.",
    );
  });

  it("AI error or timeout", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "FAILED", count: 2 })).toBe(
      "The AI could not be used, so the standard placement was used. Placed 2 fields; check them before sending.",
    );
  });

  it("bad or empty reply", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "UNUSABLE", count: 1 })).toBe(
      "The AI suggested no usable places, so the standard placement was used. Placed 1 field; check it before sending.",
    );
  });

  it("no readable text", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "NO_TEXT", count: 5 })).toBe(
      "The documents have no readable text, so the standard placement was used. Placed 5 fields; check them before sending.",
    );
  });

  it("no document or signer", () => {
    expect(placementNotice({ kind: "NOTHING_TO_PLACE" })).toBe("Add a document and a signer first. Nothing was added.");
  });

  it("an unreadable document does not blame the AI", () => {
    expect(placementNotice({ kind: "FALLBACK", reason: "UNREADABLE", count: 2 })).toBe(
      "A document could not be read, so the standard placement was used. Placed 2 fields; check them before sending.",
    );
  });

  it("nothing missing", () => {
    expect(placementNotice({ kind: "NOTHING_MISSING" })).toBe(
      "Every signer already has a signature field on every document. Nothing was added.",
    );
  });

  it("a fallback that adds nothing says so instead of 'Placed 0'", () => {
    const text = placementNotice({ kind: "FALLBACK", reason: "FAILED", count: 0 });
    expect(text).toContain("No fields were added.");
    expect(text).not.toContain("Placed 0");
  });
});
