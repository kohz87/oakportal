import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { FieldToolsCard } from "./FieldToolsCard";
import { FieldToolsNotes } from "./FieldToolsNotes";
import { FullScreenTools } from "./FullScreenTools";
import { StepDocuments } from "./StepDocuments";
import type { WizardControls } from "./wizard-controls";

// What each place on the fields and documents steps says about missing signatures.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./DocumentSourcePanel", () => ({ DocumentSourcePanel: () => null }));
vi.mock("./CompanyPicker", () => ({ CompanyPicker: () => null }));
vi.mock("./EnvelopeDocsCard", () => ({ EnvelopeDocsCard: () => null }));

describe("signature rule callers", () => {
  it("the documents step says the rule in one line", () => {
    const ctl = {
      state: initialWizardState(null, null),
      pickers: { companies: [], vault: [], generated: [], sharePointOn: false, senderMailed: true },
      busy: null,
      uploadFailures: [],
      changeCompany: async () => undefined,
      uploadFiles: async () => undefined,
      addFromSharePoint: async () => undefined,
      removeDocument: async () => undefined,
      goTo: () => undefined,
    } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepDocuments ctl={ctl} />);
    expect(html).toContain("Every signer and every document needs a Signature field (step 3).");
    expect(html).not.toContain("Initials are added");
  });

  it("the fields card leaves the rule and missing signatures to the tabs and chips", () => {
    const html = renderToStaticMarkup(
      <>
      <FieldToolsCard
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        fields={[]}
        actions={null}
        autoPlacing={false}
        busy={false}
        onAutoPlace={() => undefined}
        notice={null}
        aiOn={false}
      />
      <FieldToolsNotes
        overlaps={[]}
        problems={[
          { code: "DOCUMENT_WITHOUT_SIGNER", message: "Annex.pdf needs a signature field." },
          { code: "SIGNATURE_MISSING", message: "Mei Ling Tan needs a signature field." },
          { code: "EMAIL_MISSING", message: "Ravi Kumar needs an email." },
        ]}
      />
      </>,
    );
    expect(html).not.toContain("every document needs one");
    // The server's signature problems are not repeated either; other problems are shown.
    expect(html).not.toContain("Annex.pdf needs a signature field.");
    expect(html).not.toContain("Mei Ling Tan needs a signature field.");
    expect(html).toContain("Ravi Kumar needs an email.");
  });

  it("the full screen tools name a signer and document still missing a signature", () => {
    const html = renderToStaticMarkup(
      <FullScreenTools
        fields={[]}
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        gaps={["Mei Ling Tan needs a signature field."]}
      />,
    );
    expect(html).toContain("Mei Ling Tan needs a signature field.");
  });

  it("the full screen tools show no gap line when nothing is missing", () => {
    const html = renderToStaticMarkup(
      <FullScreenTools
        fields={[]}
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        gaps={[]}
      />,
    );
    expect(html).not.toContain("needs a signature");
  });
});
