import { describe, expect, it } from "vitest";
import { sameText } from "./same-text";

describe("sameText", () => {
  it("ignores edge spaces and the style of line breaks", () => {
    expect(sameText("<p>ZZ</p>", " <p>ZZ</p>\r\n")).toBe(true);
    expect(sameText("a\nb", "a\r\nb")).toBe(true);
  });
  it("counts null and empty as the same, and real changes as different", () => {
    expect(sameText("", null)).toBe(true);
    expect(sameText("a", "b")).toBe(false);
  });
});
