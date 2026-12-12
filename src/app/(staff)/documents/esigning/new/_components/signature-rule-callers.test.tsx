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

const RULE = "nobody signs cannot be included yet";

describe("signature rule callers", () => {
  it("the documents step shows the rule", () => {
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
    expect(renderToStaticMarkup(<StepDocuments ctl={ctl} />)).toContain(RULE);
  });

  it("the fields card shows the rule", () => {
    const html = renderToStaticMarkup(
      <FieldToolsCard
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        allSigners={[]}
        activeSignerId={null}
        onActive={() => undefined}
        gaps={["Mei Ling Tan in Loan agreement"]}
        problems={[]}
      />,
    );
    expect(html).toContain(RULE);
    expect(html).toContain("Still needs a signature: Mei Ling Tan in Loan agreement");
  });

  it("the full screen tools name a signer and document still missing a signature", () => {
    const html = renderToStaticMarkup(
      <FullScreenTools
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        gaps={["Mei Ling Tan in Loan agreement"]}
      />,
    );
    expect(html).toContain("Mei Ling Tan in Loan agreement");
  });

  it("the full screen tools show no gap line when nothing is missing", () => {
    const html = renderToStaticMarkup(
      <FullScreenTools
        tool="SIGNATURE"
        onTool={() => undefined}
        signers={[]}
        activeSignerId={null}
        onActive={() => undefined}
        gaps={[]}
      />,
    );
    expect(html).not.toContain("Still needs");
  });
});
