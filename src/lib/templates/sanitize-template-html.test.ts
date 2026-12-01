import { describe, expect, it } from "vitest";
import { sanitizeTemplateHtml } from "./sanitize-template-html";

describe("sanitizeTemplateHtml", () => {
  it("drops scripts and event handlers but keeps alignment", () => {
    const out = sanitizeTemplateHtml('<p style="text-align:center" onclick="x()">Hi</p><script>bad()</script>');
    expect(out).toContain('<p style="text-align:center">Hi</p>');
    expect(out).not.toContain("script");
    expect(out).not.toContain("onclick");
  });

  it("drops a picture whose source is missing, null or not allowed, and keeps a data picture", () => {
    expect(sanitizeTemplateHtml('<p>a</p><img src="null"><img><img src="javascript:x()"><img src="/files/x.png"><img src="https://example.com/x.png">')).toBe("<p>a</p>");
    expect(sanitizeTemplateHtml('<img src="data:image/png;base64,AAAA" alt="Logo">')).toContain('src="data:image/png;base64,AAAA"');
  });

  it("drops javascript links", () => {
    expect(sanitizeTemplateHtml('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
  });
});
