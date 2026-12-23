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

  it("keeps how far a cell with a look of its own reaches, and drops it from any other as it always did", () => {
    const cell = (style: string, spans: string) => "<table><tbody><tr><td " + spans + (style ? ' style="' + style + '"' : "") + ">ZZ</td></tr></tbody></table>";
    const look = "--oak-look:cell top=single_0.5 right=single_0.5 bottom=single_0.5 left=single_0.5 padding=0_5.4_0_5.4 align=top width=150";
    expect(sanitizeTemplateHtml(cell(look, 'colspan="2" rowspan="3"'), "now")).toMatch(/<td (?=[^>]*colspan="2")(?=[^>]*rowspan="3")/);
    expect(sanitizeTemplateHtml(cell(look, 'colspan="1000" rowspan="x"'), "now")).not.toContain("span=");
    for (const letters of ["now", "before"] as const) {
      expect(sanitizeTemplateHtml(cell("", 'colspan="2"'), letters)).not.toContain("span=");
      expect(sanitizeTemplateHtml(cell(look, "") + cell("", 'rowspan="2"'), letters)).not.toContain("span=");
    }
  });
});
