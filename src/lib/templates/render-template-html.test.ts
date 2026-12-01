import { describe, expect, it } from "vitest";
import { renderTemplateHtml } from "./render-template-html";
import { sanitizeTemplateHtml } from "./sanitize-template-html";

const DATA = { company: { name: "Kopi Lane Holdings Pte Ltd" }, today: "1 Dec 2026" };
const DOC = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Resolved for {{company.name}}" }] }] };

describe("renderTemplateHtml", () => {
  it("fills the editor JSON with the company data", () => {
    const html = renderTemplateHtml({ contentJson: DOC, data: DATA, partials: [] });
    expect(html).toContain("Resolved for Kopi Lane Holdings Pte Ltd");
  });
  it("falls back to the stored HTML when the template has no editor JSON, so the page is not blank", () => {
    const html = renderTemplateHtml({ contentJson: null, contentHtml: "<p>Meeting held on {{today}} for {{company.name}}</p>", data: DATA, partials: [] });
    expect(html).toContain("Meeting held on 1 Dec 2026 for Kopi Lane Holdings Pte Ltd");
  });
  it("also falls back when the editor JSON is only an empty paragraph", () => {
    const empty = { type: "doc", content: [{ type: "paragraph" }] };
    const html = renderTemplateHtml({ contentJson: empty, contentHtml: "<p>Hello {{company.name}}</p>", data: DATA, partials: [] });
    expect(html).toContain("Hello Kopi Lane Holdings Pte Ltd");
  });
  it("prefers the editor JSON when it has text", () => {
    const html = renderTemplateHtml({ contentJson: DOC, contentHtml: "<p>Old text</p>", data: DATA, partials: [] });
    expect(html).not.toContain("Old text");
  });
  it("refuses stored HTML that needs repeat blocks or shared sections, with a plain message", () => {
    const repeat = "<p>{{#each officers as officer}}</p><p>{{officer.name}}</p><p>{{/each}}</p>";
    expect(() => renderTemplateHtml({ contentJson: null, contentHtml: repeat, data: DATA, partials: [] })).toThrow(/repeating blocks or shared sections/);
    expect(() => renderTemplateHtml({ contentJson: null, contentHtml: "<p>{{> sign_off}}</p>", data: DATA, partials: [] })).toThrow(/repeating blocks or shared sections/);
  });
  it("also refuses them in the form the app's sanitiser stores, where the > of a shared section is saved as &gt;", () => {
    const saved = sanitizeTemplateHtml("<p>{{> sign_off}}</p><p>{{#each officers as officer}}</p>");
    expect(saved).toContain("{{&gt;");
    expect(() => renderTemplateHtml({ contentJson: null, contentHtml: saved, data: DATA, partials: [] })).toThrow(/repeating blocks or shared sections/);
  });
  it("ignores the Oakcloud Word template notice instead of printing it", () => {
    const notice = '<p data-oakdoc-template="true">Word-format template. Open it in Word.</p>';
    const html = renderTemplateHtml({ contentJson: { oakDoc: {} }, contentHtml: notice, data: DATA, partials: [] });
    expect(html).not.toContain("Word-format");
    expect(html).not.toContain("oakdoc");
  });
  it("never lets stored HTML bring a picture without a source", () => {
    const html = renderTemplateHtml({ contentJson: null, contentHtml: '<p>Hi</p><img src="null">', data: DATA, partials: [] });
    expect(html).not.toContain("<img");
  });
});
