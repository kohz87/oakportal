import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentsButton } from "./DocumentsButton";

const doc = (id: string) => ({
  id,
  name: "Offer " + id + ".pdf",
  blocked: null,
});

describe("DocumentsButton", () => {
  it("shows an icon and the number, with 1 document as its name and hover text", () => {
    const html = renderToStaticMarkup(
        <DocumentsButton
          envelopeId="e1"
          documents={[doc("a")]}
          title="Lantern pack"
        />,
    );
    expect(html).toContain('title="1 document"');
    expect(html).toContain('aria-label="1 document in Lantern pack"');
    expect(html).toContain("</svg>1</button>");
  });

  it("is a plain button without the outlined button look, so the count has no border", () => {
    const html = renderToStaticMarkup(<DocumentsButton envelopeId="e1" documents={[doc("a")]} title="Lantern pack" />);
    expect(html).toContain('class="esg-docs"');
    expect(html).not.toContain("btn");
  });

  it("says 3 documents for three, and names the envelope for a screen reader", () => {
    const html = renderToStaticMarkup(
      <DocumentsButton
        envelopeId="e1"
        documents={[doc("a"), doc("b"), doc("c")]}
        title="Lantern pack"
      />,
    );
    expect(html).toContain("</svg>3</button>");
    expect(html).toContain('title="3 documents"');
    expect(html).toContain('aria-label="3 documents in Lantern pack"');
  });

  it("shows an empty cell that says No documents, with no button, when there are none", () => {
    const html = renderToStaticMarkup(
      <DocumentsButton envelopeId="e1" documents={[]} title="Lantern pack" />,
    );
    expect(html).toContain("No documents");
    expect(html).not.toContain("<button");
  });
});
