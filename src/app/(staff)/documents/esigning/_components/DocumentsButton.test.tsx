import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentsButton } from "./DocumentsButton";

const doc = (id: string) => ({
  id,
  name: "Offer " + id + ".pdf",
  blocked: null,
});

describe("DocumentsButton", () => {
  it("says 1 document for one", () => {
    expect(
      renderToStaticMarkup(
        <DocumentsButton
          envelopeId="e1"
          documents={[doc("a")]}
          title="Lantern pack"
        />,
      ),
    ).toContain(">1 document<");
  });

  it("says 3 documents for three, and names the envelope for a screen reader", () => {
    const html = renderToStaticMarkup(
      <DocumentsButton
        envelopeId="e1"
        documents={[doc("a"), doc("b"), doc("c")]}
        title="Lantern pack"
      />,
    );
    expect(html).toContain(">3 documents<");
    expect(html).toContain('aria-label="3 documents in Lantern pack"');
  });

  it("says No documents, with no button, when there are none", () => {
    const html = renderToStaticMarkup(
      <DocumentsButton envelopeId="e1" documents={[]} title="Lantern pack" />,
    );
    expect(html).toContain("No documents");
    expect(html).not.toContain("<button");
  });
});
