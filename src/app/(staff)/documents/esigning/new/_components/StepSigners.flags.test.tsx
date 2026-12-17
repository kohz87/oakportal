import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepSigners } from "./StepSigners";
import type { WizardControls } from "./wizard-controls";

const seen = vi.hoisted(() => ({ box: {} as Record<string, unknown>, manual: {} as Record<string, unknown>, pinned: 0 }));
vi.mock("./SignerEmailBox", () => ({
  SignerEmailBox: (props: Record<string, unknown>) => {
    seen.box = props;
    return null;
  },
}));
vi.mock("./ManualSignerForm", () => ({
  ManualSignerForm: (props: Record<string, unknown>) => {
    seen.manual = props;
    return null;
  },
}));
vi.mock("./PinnedCard", () => ({
  PinnedCard: () => {
    seen.pinned += 1;
    return null;
  },
}));
vi.mock("./OfficerSourcesCard", () => ({ OfficerSourcesCard: () => null }));
vi.mock("./ContactSearchCard", () => ({ ContactSearchCard: () => null }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("the Signers step's permission flags", () => {
  it("passes each permission to the part it governs, with the contacts already signing", () => {
    const signer = { id: "s1", name: "ZZ UX TEST Mei Ling", role: "Signer", email: "", group: "A", contactId: "contact-1", officerId: null };
    const state = { ...initialWizardState(null, null), companyId: "c1", signers: [signer] };
    for (const [canSaveContact, canLinkOfficer, canPinSigners] of [[true, false, false], [false, true, true]]) {
      seen.pinned = 0;
      const ctl = { state, pickers: { alwaysCc: [], canSaveContact, canLinkOfficer, canPinSigners }, update: () => undefined, setPending: () => undefined, setFields: () => undefined };
      renderToStaticMarkup(<StepSigners ctl={ctl as unknown as WizardControls} />);
      expect(seen.box).toMatchObject({ canLinkOfficer, signer });
      expect(seen.manual).toMatchObject({ canSaveContact, signerContactIds: ["contact-1"] });
      expect(seen.pinned).toBe(canPinSigners ? 1 : 0);
    }
  });
});
