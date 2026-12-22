import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardDocument, WizardField, WizardState } from "../_lib/wizard-types";
import { ReviewPreview } from "./ReviewPreview";

// The page is drawn by PreviewPage; here it only prints which page it was given.
vi.mock("./PreviewPage", () => ({
  PreviewPage: (props: { page: number }) => <i>{`page ${props.page}`}</i>,
}));

describe("ReviewPreview", () => {
  const doc = (extra: Partial<WizardDocument> = {}): WizardDocument => ({ envelopeDocumentId: "d1", name: "Lease.pdf", pageCount: 3, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null, ...extra });
  const field = (extra: Partial<WizardField> = {}): WizardField => ({ key: "1", documentId: "d1", page: 2, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "", ...extra });
  const stateWith = (documents: WizardDocument[], fields: WizardField[] = []): WizardState =>
    ({ envelopeId: "e1", documents, fields, signers: [] }) as unknown as WizardState;

  it("opens on the first page with a field and shows the page, field count and copy line", () => {
    const html = renderToStaticMarkup(<ReviewPreview state={stateWith([doc()], [field()])} documentIndex={0} onEdit={() => undefined} />);
    expect(html).toContain("page 2");
    expect(html).toContain("Page 2 of 3");
    expect(html).toContain("1 field");
    expect(html).toContain("Copy to everyone");
    expect(html).toContain('aria-label="Open a larger preview of Lease"');
  });

  it("says the copy goes to its signers and the sender for a signers-only document", () => {
    const html = renderToStaticMarkup(<ReviewPreview state={stateWith([doc({ visibility: "SIGNERS_ONLY" })])} documentIndex={0} onEdit={() => undefined} />);
    expect(html).toContain("Copy to its signers and you");
  });

  it("disables both page buttons for a one-page document", () => {
    const html = renderToStaticMarkup(<ReviewPreview state={stateWith([doc({ pageCount: 1, hash: "zz" })])} documentIndex={0} onEdit={() => undefined} />);
    expect((html.match(/disabled=""/g) ?? []).length).toBe(2);
  });
});
