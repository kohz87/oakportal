import { describe, expect, it } from "vitest";
import { toRichContent } from "./to-rich-content";

describe("toRichContent", () => {
  it("returns null for blank or missing text", () => {
    expect(toRichContent(null)).toBeNull();
    expect(toRichContent(undefined)).toBeNull();
    expect(toRichContent("   \n ")).toBeNull();
  });

  it("keeps plain text with a bare less-than sign as text", () => {
    expect(toRichContent("a < b")).toEqual({ kind: "text", text: "a < b" });
  });

  it("keeps line breaks in plain text", () => {
    expect(toRichContent("First line\nSecond line")).toEqual({ kind: "text", text: "First line\nSecond line" });
  });

  it("treats tagged text as HTML", () => {
    expect(toRichContent("<p>Hi</p>")).toEqual({ kind: "html", html: "<p>Hi</p>" });
  });

  it("returns null when a script is all that is left", () => {
    expect(toRichContent("<script>alert(1)</script>")).toBeNull();
  });

  it("sanitises mixed hostile markup and keeps the allowed part", () => {
    const out = toRichContent('<p>Hi <img src=x onerror=alert(1)></p><script>bad()</script>');
    expect(out?.kind).toBe("html");
    const html = out?.kind === "html" ? out.html : "";
    expect(html).toContain("Hi");
    expect(html).not.toContain("script");
    expect(html).not.toContain("onerror");
  });
});
