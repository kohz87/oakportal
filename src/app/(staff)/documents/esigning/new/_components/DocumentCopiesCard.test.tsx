import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WizardDocument } from "../_lib/wizard-types";
import { DocumentCopiesCard } from "./DocumentCopiesCard";

const documents: WizardDocument[] = [
  { envelopeDocumentId: "d1", name: "Resolution.pdf", pageCount: 2, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null },
  { envelopeDocumentId: "d2", name: "Annex.pdf", pageCount: 1, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "SIGNERS_ONLY", companyId: null },
];

describe("DocumentCopiesCard", () => {
  it("shows a labelled select per document with its stored value", () => {
    const markup = renderToStaticMarkup(<DocumentCopiesCard documents={documents} busy={false} onVisibility={() => undefined} />);
    expect(markup).toContain('aria-label="Who gets a copy of Resolution.pdf"');
    expect(markup).toContain('aria-label="Who gets a copy of Annex.pdf"');
    expect(markup).toMatch(/<option value="SIGNERS_ONLY" selected="">Its signers and you<\/option>/);
    expect(markup).toMatch(/<option value="EVERYONE" selected="">Everyone in the envelope<\/option>/);
    expect(markup).toContain("Copy goes to");
    // The sender gets every document whichever is chosen, and the card says so.
    expect(markup).toContain("You, the sender, always get every document. Saved as you change it.");
  });
});
