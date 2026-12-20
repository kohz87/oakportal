import { describe, expect, it } from "vitest";
import { buildResponsePdfHtml, type ResponsePdfInput } from "./build-response-pdf-html";
import type { PdfField } from "./pdf/pdf-types";

const field = (patch: Partial<PdfField>): PdfField => ({ label: "Question", text: "Answer", width: 100, breakBefore: false, signatureSrc: null, files: [], ...patch });

const base: ResponsePdfInput = {
  title: "Client onboarding",
  description: null,
  reference: "A1B2C3D4",
  submittedText: "25 Nov 2026, 11:24",
  respondent: "Mei Ling Tan",
  company: "Kopi Lane Holdings Pte. Ltd.",
  logoDataUri: null,
  items: [],
};

describe("buildResponsePdfHtml", () => {
  it("escapes every value, in labels, answers, the title and the description", () => {
    const html = buildResponsePdfHtml({
      ...base,
      title: "<i>Form</i>",
      description: "<script>x</script>",
      items: [{ kind: "field", field: field({ label: "<b>Name</b>", text: "A & B <script>y</script>" }) }],
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Name</b>");
    expect(html).toContain("&lt;b&gt;Name&lt;/b&gt;");
    expect(html).toContain("A &amp; B");
    expect(html).toContain("&lt;i&gt;Form&lt;/i&gt;");
  });

  it("says who, when and the reference, and shows the description", () => {
    const html = buildResponsePdfHtml({ ...base, description: "Tell us about your business." });
    expect(html).toContain("Submitted 25 Nov 2026, 11:24 (Singapore time)");
    expect(html).toContain("Reference A1B2C3D4");
    expect(html).toContain("Mei Ling Tan");
    expect(html).toContain("Tell us about your business.");
  });

  it("prints the logo only when it is an inline image", () => {
    const good = buildResponsePdfHtml({ ...base, logoDataUri: "data:image/png;base64,iVBORw0KGgo=" });
    expect(good).toContain('<img class="logo" src="data:image/png;base64,iVBORw0KGgo="');
    const hostile = buildResponsePdfHtml({ ...base, logoDataUri: "https://example.test/logo.png" });
    expect(hostile).not.toContain("<img");
    const script = buildResponsePdfHtml({ ...base, logoDataUri: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="onerror="x' });
    expect(script).not.toContain("<img");
  });

  it("lays questions out by width and starts a new row on a break", () => {
    const html = buildResponsePdfHtml({
      ...base,
      items: [
        { kind: "field", field: field({ label: "Half", width: 50 }) },
        { kind: "field", field: field({ label: "Third", width: 33 }) },
        { kind: "field", field: field({ label: "New row", width: 25, breakBefore: true }) },
      ],
    });
    expect(html).toContain("grid-column: span 6");
    expect(html).toContain("grid-column: span 4");
    expect(html).toContain("grid-column: 1 / span 3");
  });

  it("prints a drawn signature as an image and files by name, and a dash for no answer", () => {
    const html = buildResponsePdfHtml({
      ...base,
      items: [
        { kind: "field", field: field({ label: "Signed", text: "", signatureSrc: "data:image/png;base64,iVBORw0KGgo=" }) },
        { kind: "field", field: field({ label: "Passport", text: "", files: ["passport-1.pdf"] }) },
        { kind: "field", field: field({ label: "Notes", text: "" }) },
      ],
    });
    expect(html).toContain('class="signature" src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).toContain("passport-1.pdf");
    expect(html).toContain('class="value empty"');
  });

  it("prints info blocks, FAQ items and repeating entries as cards", () => {
    const html = buildResponsePdfHtml({
      ...base,
      items: [
        { kind: "info", block: { kind: "heading", level: 2, title: "Your details", html: "", faq: [], width: 100, breakBefore: false } },
        { kind: "info", block: { kind: "text", level: 3, title: "", html: "<p>Read this first.</p>", faq: [], width: 100, breakBefore: false } },
        { kind: "info", block: { kind: "faq", level: 2, title: "Questions", html: "", faq: [{ question: "Why?", answerHtml: "<p>Because.</p>" }], width: 100, breakBefore: false } },
        {
          kind: "repeat",
          repeat: { title: "Shareholders", hint: null, entries: [{ title: "Shareholder 1", fields: [field({ label: "Name", text: "Arjun Nair", width: 50 })] }, { title: "Shareholder 2", fields: [field({ label: "Name", text: "Wei Jie Lim", width: 50 })] }] },
        },
      ],
    });
    expect(html).toContain("<h2>Your details</h2>");
    expect(html).toContain("Read this first.");
    expect(html).toContain("Why?");
    expect(html.split('class="repeat-card"').length - 1).toBe(2);
    expect(html).toContain("Shareholder 2");
  });

  it("handles no answers", () => {
    expect(buildResponsePdfHtml(base)).toContain("No answers were given.");
  });
});
