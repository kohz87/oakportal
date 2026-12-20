import { describe, expect, it } from "vitest";
import { readFieldHint } from "./read-field-hint";

describe("readFieldHint", () => {
  it("reads the subtext of a question as a hint", () => {
    expect(readFieldHint({ type: "SHORT_TEXT", subtext: "As on your NRIC" })).toEqual({ kind: "text", text: "As on your NRIC" });
  });

  it("does not read a paragraph subtext as a hint (it is the block body)", () => {
    expect(readFieldHint({ type: "PARAGRAPH", subtext: "Body text" })).toBeNull();
    expect(readFieldHint({ type: "HTML", subtext: "<p>x</p>" })).toBeNull();
  });

  it("returns null for blank or missing subtext", () => {
    expect(readFieldHint({ type: "SHORT_TEXT", subtext: null })).toBeNull();
    expect(readFieldHint({ type: "SHORT_TEXT", subtext: "  " })).toBeNull();
  });

  it("sanitises html subtext", () => {
    const out = readFieldHint({ type: "LONG_TEXT", subtext: "<b>Bold</b><script>x()</script>" });
    expect(out?.kind).toBe("html");
    expect(out?.kind === "html" ? out.html : "").not.toContain("script");
  });
});
