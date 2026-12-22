import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { splitNamesakes } from "./split-namesakes";

const row = (id: string, extra: Partial<{ source: string; role: string; address: string | null; idNumberHash: string | null }> = {}) => ({ id, source: "officers", contactId: null, idNumberHash: null, role: "DIRECTOR", address: null, ...extra });

describe("splitNamesakes", () => {
  it("parts two directors of one name, and people of one name at different addresses", () => {
    expect(splitNamesakes([row("a"), row("b")])).toHaveLength(2);
    expect(splitNamesakes([row("a", { address: "1 ZZ Road" }), row("b", { source: "shareholders", role: "", address: "2 ZZ Road" })])).toHaveLength(2);
  });

  it("keeps a director who is also a shareholder, and rows joined by an ID number, as one", () => {
    expect(splitNamesakes([row("a", { address: "1 ZZ Road" }), row("b", { source: "shareholders", role: "", address: "1, ZZ road." })])).toHaveLength(1);
    expect(splitNamesakes([row("a", { idNumberHash: "h" }), row("b", { idNumberHash: "h" })])).toHaveLength(1);
  });

  // Regression: two shareholders of one name were joined into one person with one's details.
  it("parts two shareholders of one name, unless one person holds two classes at one address", () => {
    const holder = (id: string, role: string, address: string | null) => row(id, { source: "shareholders", role, address });
    expect(splitNamesakes([holder("a", "ORDINARY", null), holder("b", "ORDINARY", null)])).toHaveLength(2);
    expect(splitNamesakes([holder("a", "ORDINARY", null), holder("b", "PREFERENCE", null)])).toHaveLength(2);
    // Whichever of the two states its address.
    expect(splitNamesakes([holder("a", "ORDINARY", "1 ZZ Road"), holder("b", "PREFERENCE", null)])).toHaveLength(2);
    expect(splitNamesakes([holder("a", "ORDINARY", null), holder("b", "PREFERENCE", "1 ZZ Road")])).toHaveLength(2);
    expect(splitNamesakes([holder("a", "ORDINARY", "1 ZZ Road"), holder("b", "PREFERENCE", "1 ZZ Road")])).toHaveLength(1);
  });

  it("never loses or repeats a row", () => {
    const rows = fc.uniqueArray(
      fc.record({ id: fc.string({ minLength: 1 }), source: fc.constantFrom("officers", "shareholders"), contactId: fc.constant(null), idNumberHash: fc.constant(null), role: fc.constantFrom("DIRECTOR", "SECRETARY"), address: fc.constantFrom(null, "x", "y") }),
      { selector: (item) => item.id },
    );
    fc.assert(fc.property(rows, (list) => {
      expect(splitNamesakes(list).flat().map((item) => item.id).sort()).toEqual(list.map((item) => item.id).sort());
    }));
  });
});
