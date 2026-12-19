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

  it("lays out the main column (in this envelope, add documents), then the side column (company, title), with the title ready before a draft", () => {
    const html = render(null, []);
    const at = ["<h2>In this envelope</h2>", "<h2>Add documents</h2>", "<h2>Company</h2>", "<h2>Envelope title</h2>"].map((heading) => html.indexOf(heading));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(html).toContain('aria-label="Envelope title"');
    // Two independent columns: one row, one side column holding both narrow cards.
    expect(html.split('<div class="side-col wiz-side esg-col-still">').length - 1).toBe(1);
    expect(html.split('class="row"').length - 1).toBe(1);
  });

  it("says which file is being added", () => {
    const state = initialWizardState(null, null);
    const ctl = { state, pickers: { companies: [], vault: [], generated: [], sharePointOn: false }, busy: "upload", uploadFailures: [], uploadProgress: { done: 1, total: 3, name: "Annex.pdf" } } as unknown as WizardControls;
    expect(renderToStaticMarkup(<StepDocuments ctl={ctl} />)).toContain("Adding 2 of 3: Annex.pdf");
  });
});
