import { describe, expect, it } from "vitest";
import { sanitizeTemplateHtml } from "./sanitize-template-html";

describe("sanitizeTemplateHtml", () => {
  it("drops scripts and event handlers but keeps alignment", () => {
    const out = sanitizeTemplateHtml('<p style="text-align:center" onclick="x()">Hi</p><script>bad()</script>');
    expect(out).toContain('<p style="text-align:center">Hi</p>');
    expect(out).not.toContain("script");
    expect(out).not.toContain("onclick");
  });

  it("drops javascript links", () => {
    expect(sanitizeTemplateHtml('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
  });
});
