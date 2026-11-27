import { describe, expect, it } from "vitest";
import { splitHighlightMany } from "./split-highlight-many";

describe("splitHighlightMany", () => {
  it("marks every term once and keeps the rest", () => {
    const pieces = splitHighlightMany("Invoice INV-204 from Harbourline Logistics", ["inv-204", "harbourline"]);
    expect(pieces.filter((p) => p.highlight).map((p) => p.text)).toEqual(["INV-204", "Harbourline"]);
    expect(pieces.map((p) => p.text).join("")).toBe("Invoice INV-204 from Harbourline Logistics");
  });
  it("returns the text whole with no terms", () => {
    expect(splitHighlightMany("abc", [])).toEqual([{ text: "abc", highlight: false }]);
  });
});
