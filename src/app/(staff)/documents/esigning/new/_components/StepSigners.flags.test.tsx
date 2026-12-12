import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepSigners } from "./StepSigners";
import type { WizardControls } from "./wizard-controls";

const seen = vi.hoisted(() => ({ officers: {} as Record<string, unknown>, manual: {} as Record<string, unknown> }));
vi.mock("./OfficerSourcesCard", () => ({
  OfficerSourcesCard: (props: Record<string, unknown>) => {
    seen.officers = props;
    return null;
  },
}));
vi.mock("./ManualSignerForm", () => ({
  ManualSignerForm: (props: Record<string, unknown>) => {
    seen.manual = props;
    return null;
  },
}));
vi.mock("./ContactSearchCard", () => ({ ContactSearchCard: () => null }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("the Signers step's Save to Contacts flags", () => {
  it("passes each permission to the card it governs, with the contacts already signing", () => {
    const signer = { id: "s1", name: "Mei Ling Tan", role: "Signer", email: "", group: "A", contactId: "contact-1", officerId: null };
    const state = { ...initialWizardState(null, null), companyId: "c1", signers: [signer] };
    for (const [canSaveContact, canLinkOfficer] of [[true, false], [false, true]]) {
      const ctl = { state, pickers: { alwaysCc: [], canSaveContact, canLinkOfficer }, update: () => undefined, setPending: () => undefined, setFields: () => undefined };
      renderToStaticMarkup(<StepSigners ctl={ctl as unknown as WizardControls} />);
      expect(seen.officers).toMatchObject({ canLinkOfficer, signerContactIds: ["contact-1"] });
      expect(seen.manual).toMatchObject({ canSaveContact, signerContactIds: ["contact-1"] });
    }
  });
});
