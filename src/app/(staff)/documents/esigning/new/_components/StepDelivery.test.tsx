import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepDelivery } from "./StepDelivery";
import type { WizardControls } from "./wizard-controls";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("StepDelivery", () => {
  it("has who gets each document and names who is in CC, with no second place to add or remove them", () => {
    const state = {
      ...initialWizardState(null, null, ["records@kopi.example"]),
      documents: [{ envelopeDocumentId: "d1", name: "Lease", pageCount: 1, sourceLabel: "", sourceId: null, visibility: "EVERYONE" as const, companyId: null }],
    };
    const ctl = { state, busy: null, pickers: { alwaysCc: ["records@kopi.example"], linkedFolders: [], sharePointOn: false, senderMailed: true } } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepDelivery ctl={ctl} />);
    for (const text of ["Copy goes to", "Send a copy to CC", "records", 'id="wizard-expiry"']) expect(html).toContain(text);
    for (const text of ["Copy when completed (CC)", 'aria-label="CC email address"', 'aria-label="Remove records@kopi.example"']) expect(html).not.toContain(text);
  });
});
