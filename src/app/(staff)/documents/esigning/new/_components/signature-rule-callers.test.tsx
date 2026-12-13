import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { FieldToolsCard } from "./FieldToolsCard";
import { FullScreenTools } from "./FullScreenTools";
import { StepDocuments } from "./StepDocuments";
import type { WizardControls } from "./wizard-controls";

// Each caller of SignatureRuleNote must show the rule, so removing one fails here.
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./DocumentSourcePanel", () => ({ DocumentSourcePanel: () => null }));
vi.mock("./CompanyPicker", () => ({ CompanyPicker: () => null }));
vi.mock("./EnvelopeDocsCard", () => ({ EnvelopeDocsCard: () => null }));

const RULE = "every document needs one";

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

  it("the fields card shows the rule", () => {
    const html = renderToStaticMarkup(
      <FieldToolsCard
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        fields={[]}
        overlaps={[]}
        gaps={["Annex needs a signature field."]}
        problems={[
          { code: "DOCUMENT_WITHOUT_SIGNER", message: "Annex.pdf needs a signature field." },
          { code: "SIGNATURE_MISSING", message: "Mei Ling Tan needs a signature field." },
          { code: "EMAIL_MISSING", message: "Ravi Kumar needs an email." },
        ]}
      />,
    );
    expect(html).toContain(RULE);
    // Each gap once: the server's signature problems are not repeated under the live lines.
    expect(html).toContain("Annex needs a signature field.");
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
