import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepDelivery } from "./StepDelivery";
import type { WizardControls } from "./wizard-controls";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("StepDelivery", () => {
  it("has who gets each document and names who is in CC, where they can be added and removed", () => {
    const state = {
      ...initialWizardState(null, null, ["records@kopi.example"]),
      documents: [{ envelopeDocumentId: "d1", name: "Lease", pageCount: 1, sourceLabel: "", sourceId: null, visibility: "EVERYONE" as const, companyId: null }],
    };
    const alwaysCc = { list: [], busy: null, error: null, has: () => true, set: async () => undefined, setMany: async () => undefined };
    const ctl = { state, busy: null, alwaysCc, pickers: { canSetAlwaysCc: true, alwaysCc: ["records@kopi.example"], linkedFolders: {}, sharePointOn: false, senderMailed: true } } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepDelivery ctl={ctl} />);
    for (const text of ["Copy goes to", "Send a copy to CC", "1 recipient", "records", 'id="wizard-expiry"', "Add CC recipient", "Manage delivery and filing of completed documents.", 'aria-label="Remove records@kopi.example from this envelope"', 'aria-label="Always CC records@kopi.example"']) expect(html).toContain(text);
    // The search and the email box open in a dialog, so the card itself stays short.
    expect(html).not.toContain('id="cc-email"');
  });
});
