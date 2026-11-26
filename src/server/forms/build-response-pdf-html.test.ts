import { describe, expect, it } from "vitest";
import { buildResponsePdfHtml } from "./build-response-pdf-html";

const base = {
  formTitle: "Client onboarding",
  respondentName: "Mei Ling Tan",
  submittedAt: "25 Nov 2026, 11:24",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  attachments: [],
};

describe("buildResponsePdfHtml", () => {
  it("escapes answers and labels", () => {
    const html = buildResponsePdfHtml({ ...base, answers: [{ label: "<b>Name</b>", value: "A & B <script>x</script>" }] });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;b&gt;Name&lt;/b&gt;");
    expect(html).toContain("A &amp; B");
  });
  it("lists attachments and handles no answers", () => {
    const html = buildResponsePdfHtml({ ...base, answers: [], attachments: ["bank-statement.pdf"] });
    expect(html).toContain("No answers were given.");
    expect(html).toContain("bank-statement.pdf");
  });
});
