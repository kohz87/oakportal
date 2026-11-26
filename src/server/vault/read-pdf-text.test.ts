import { describe, expect, it } from "vitest";
import { cleanPageText } from "./read-pdf-text";

describe("cleanPageText", () => {
  it("removes NUL bytes and collapses white space", () => {
    expect(cleanPageText("Kopi\x00 Lane   Holdings\n")).toBe("Kopi Lane Holdings");
  });

  it("returns null for a page with no text", () => {
    expect(cleanPageText(" \x00 \t ")).toBeNull();
  });
});
