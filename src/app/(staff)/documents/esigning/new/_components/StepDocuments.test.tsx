import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepDocuments } from "./StepDocuments";
import type { WizardControls } from "./wizard-controls";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./DocumentSourcePanel", () => ({ DocumentSourcePanel: () => null }));
vi.mock("./CompanyPicker", () => ({ CompanyPicker: () => null }));
vi.mock("./EnvelopeDocsCard", () => ({ EnvelopeDocsCard: () => <h2>In this envelope</h2> }));

describe("StepDocuments", () => {
  function render(busy: string | null, uploadFailures: string[]) {
    const state = {
      ...initialWizardState(null, null),
      documents: [{ envelopeDocumentId: "d1", name: "Loan", pageCount: 1, sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE" as const }],
    };
    const ctl = { state, pickers: { companies: [], vault: [], generated: [], sharePointOn: false }, busy, uploadFailures } as unknown as WizardControls;
    return renderToStaticMarkup(<StepDocuments ctl={ctl} />);
  }

  it("lists the files that were not added", () => {
    expect(render(null, ["a.doc: not a PDF."])).toContain("a.doc: not a PDF.");
  });

  it("lays out what is in the envelope, the company, the documents and the title in that order, with the title ready before a draft", () => {
    const html = render(null, []);
    const at = ["<h2>In this envelope</h2>", "<h2>Company</h2>", "<h2>Add documents</h2>", "<h2>Envelope title</h2>"].map((heading) => html.indexOf(heading));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(html).toContain('aria-label="Envelope title"');
    // Two rows of a wide card and a narrow one.
    expect(html.split('<div class="side-col wiz-side esg-col-still">').length - 1).toBe(2);
  });

  it("says which file is being added", () => {
    const state = initialWizardState(null, null);
    const ctl = { state, pickers: { companies: [], vault: [], generated: [], sharePointOn: false }, busy: "upload", uploadFailures: [], uploadProgress: { done: 1, total: 3, name: "Annex.pdf" } } as unknown as WizardControls;
    expect(renderToStaticMarkup(<StepDocuments ctl={ctl} />)).toContain("Adding 2 of 3: Annex.pdf");
  });
});
