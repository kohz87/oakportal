import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepDocuments } from "./StepDocuments";
import type { WizardControls } from "./wizard-controls";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./DocumentSourcePanel", () => ({ DocumentSourcePanel: () => null }));
vi.mock("./CompanyPicker", () => ({ CompanyPicker: () => null }));
vi.mock("./EnvelopeDocsCard", () => ({ EnvelopeDocsCard: () => null }));

describe("StepDocuments", () => {
  function render(busy: string | null, uploadFailures: string[]) {
    const state = {
      ...initialWizardState(null, null),
      documents: [{ envelopeDocumentId: "d1", name: "Loan", pageCount: 1, sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE" as const }],
    };
    const ctl = { state, pickers: { companies: [], vault: [], generated: [], sharePointOn: false }, busy, uploadFailures } as unknown as WizardControls;
    return renderToStaticMarkup(<StepDocuments ctl={ctl} />);
  }

  const next = (html: string) => /<button[^>]*>(?:(?!<\/button>).)*Next: signers/.exec(html)![0];

  it("lists the files that were not added", () => {
    expect(render(null, ["a.doc: not a PDF."])).toContain("a.doc: not a PDF.");
  });

  it("holds Next while files are still being added", () => {
    expect(next(render("upload", []))).toContain("disabled");
    expect(next(render(null, []))).not.toContain("disabled");
  });
});
