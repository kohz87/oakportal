import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentList } from "./DocumentList";

describe("DocumentList", () => {
  it("links an openable document to its file, in a new tab", () => {
    const html = renderToStaticMarkup(
      <DocumentList
        envelopeId="e1"
        documents={[{ id: "d1", name: "Offer letter.pdf", blocked: null }]}
      />,
    );
    expect(html).toContain('href="/documents/esigning/e1/documents/d1/file"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener"');
    expect(html).toContain("Offer letter.pdf");
  });

  it("lists a document this person may not open with the reason, and no link", () => {
    const html = renderToStaticMarkup(
      <DocumentList
        envelopeId="e1"
        documents={[
          { id: "d2", name: "Lease.pdf", blocked: "Needs access to the vault" },
        ]}
      />,
    );
    expect(html).toContain("Lease.pdf");
    expect(html).toContain("Needs access to the vault");
    expect(html).not.toContain("<a");
    expect(html).not.toContain("href");
  });

  it("links a finished file of a completed envelope through the artifact route", () => {
    const html = renderToStaticMarkup(
      <DocumentList
        envelopeId="e1"
        documents={[{ id: "d1", name: "Offer letter (signed).pdf", blocked: null, artifactId: "a1" }]}
      />,
    );
    expect(html).toContain('href="/documents/esigning/e1/artifacts/a1/file?inline=1"');
    expect(html).not.toContain("/documents/d1/");
  });
});
