import { describe, expect, it } from "vitest";
import { collectIdNumberStrings } from "./collect-id-number-strings";
import { hasIdNumberJson } from "./has-id-number-json";
import { maskIdJson } from "./mask-id-json";
import { maskIdText } from "./mask-id-text";

describe("maskIdText and maskIdJson", () => {
  it("shows an ID number the way a contact's is shown", () => {
    expect(maskIdText("NRIC S8812345D, and t0312345a")).toBe("NRIC S••••345D, and T••••345A");
  });

  it("copes with spaces, dashes and file names, and masking twice changes nothing", () => {
    expect(maskIdText("S 8812345 D")).toBe("S••••345D");
    expect(maskIdText("NRIC_S8812345D.pdf")).toBe("NRIC_S••••345D.pdf");
    expect(maskIdText(maskIdText("S8812345D"))).toBe("S••••345D");
    expect(maskIdText("UEN 201912345K ref ABC12345")).toBe("UEN 201912345K ref ABC12345");
  });

  it("masks every string in nested JSON, keeps the rest, and leaves the original alone", () => {
    const stored = { name: "Mei Ling Tan", director: { id: "S8812345D", lines: ["x", "G1234567X"] }, n: 3, ok: true, none: null };
    const shown = maskIdJson(stored);
    expect(shown).toEqual({ name: "Mei Ling Tan", director: { id: "S••••345D", lines: ["x", "G••••567X"] }, n: 3, ok: true, none: null });
    expect(stored.director.id).toBe("S8812345D");
  });

  it("finds the strings that hold an ID number", () => {
    expect(hasIdNumberJson({ a: ["S8812345D"] })).toBe(true);
    expect(hasIdNumberJson({ a: ["S••••345D"], b: "Kopi Lane" })).toBe(false);
    expect(collectIdNumberStrings({ a: "ID S8812345D", b: { c: "none" } })).toEqual(["ID S8812345D"]);
  });
});
