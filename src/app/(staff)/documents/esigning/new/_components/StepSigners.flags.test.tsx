import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepSigners } from "./StepSigners";
import type { WizardControls } from "./wizard-controls";

const seen = vi.hoisted(() => ({ box: {} as Record<string, unknown>, manual: {} as Record<string, unknown>, pinned: 0, search: {} as Record<string, unknown>, pinArgs: [] as unknown[], mark: "" }));
vi.mock("./SignerList", () => ({
  SignerList: ({ signers, edit, emailCompany }: { signers: unknown[]; edit: (s: unknown) => Record<string, unknown>; emailCompany: (s: unknown) => string }) => {
    seen.box = edit(signers[0]);
    seen.mark = emailCompany(signers[0]);
    return null;
  },
}));
vi.mock("./ManualSignerForm", () => ({
  ManualSignerForm: (props: Record<string, unknown>) => {
    seen.manual = props;
    return null;
  },
}));
vi.mock("./use-signer-email-companies", () => ({ useSignerEmailCompanies: () => ({ s1: "ZZ UX TEST Harbour" }) }));
vi.mock("./PinnedCard", () => ({
  PinnedCard: () => {
    seen.pinned += 1;
    return null;
  },
}));
vi.mock("./OfficerSourcesCard", () => ({ OfficerSourcesCard: () => null }));
vi.mock("./ContactSearchCard", () => ({
  ContactSearchCard: (props: Record<string, unknown>) => {
    seen.search = props;
    return null;
  },
}));
vi.mock("./use-pinned-signers", () => ({
  usePinnedSigners: (...args: unknown[]) => {
    seen.pinArgs = args;
    return { pinned: [], status: "done", busyId: null, error: null, errorId: null, isPinned: () => false, toggle: async () => undefined, retry: () => undefined, reload: () => undefined };
  },
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("the Signers step's permission flags", () => {
  it("passes each permission to the part it governs, with the contacts already signing", () => {
    const signer = { id: "s1", name: "ZZ UX TEST Mei Ling", role: "Signer", email: "", group: "A", contactId: "contact-1", officerId: null };
    const state = { ...initialWizardState(null, null), companyId: "c1", signers: [signer] };
    for (const [canSaveContact, canLinkOfficer, canPinSigners] of [[true, false, false], [false, true, true]]) {
      seen.pinned = 0;
      const ctl = { state, pickers: { alwaysCc: [], me: { name: "ZZ UX TEST Staff", email: "staff@example.com" }, canSaveContact, canLinkOfficer, canPinSigners, canUpdateContact: canLinkOfficer, canReadContacts: canSaveContact }, update: () => undefined, setPending: () => undefined, setFields: () => undefined };
      renderToStaticMarkup(<StepSigners ctl={ctl as unknown as WizardControls} />);
      expect(seen.box).toMatchObject({ canSaveContact, canLinkOfficer, canUpdateContact: canLinkOfficer, canReadContacts: canSaveContact, companyId: "c1", myEmail: "staff@example.com" });
      expect(seen.manual).toMatchObject({ canSaveContact, signerContactIds: ["contact-1"], myEmail: "staff@example.com" });
      expect(seen.mark).toBe("ZZ UX TEST Harbour");
      expect(seen.pinned).toBe(canPinSigners ? 1 : 0);
      // The envelope's company goes to the contact search and the pinned list, for its emails.
      expect(seen.search).toMatchObject({ companyId: "c1" });
      expect(seen.pinArgs).toEqual([canPinSigners, "c1"]);
    }
  });
});
