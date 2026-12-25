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

describe("what the Signers step says of the places to sign", () => {
  const html = (state: object, pickers: object = {}, blocks: object[] = []) =>
    renderToStaticMarkup(<StepSigners ctl={{ state: { ...initialWizardState(null, null), ...state }, blocks, pickers: { alwaysCc: [], me: null, ...pickers }, update: () => undefined, setPending: () => undefined, setFields: () => undefined } as unknown as WizardControls} />);
  const documents = [{ envelopeDocumentId: "d1", name: "ZZ Resolution" }];
  const signers = [{ id: "s1", name: "ZZ UX TEST Mei Ling", role: "Signer", email: "", group: "A", contactId: null, officerId: null }];

  it("names the signature block nobody signs, and its document", () => {
    expect(html({ documents, signers }, {}, [{ key: "k", documentId: "d1", who: "Witness", page: 2, lines: [] }])).toContain("Nobody signs here yet: Witness (ZZ Resolution, page 2). Add who does, then choose them for it on Place fields.");
    expect(html({ documents, signers })).not.toContain("Nobody signs here yet");
  });

  // On a phone the bar with Next stands over the foot of the card.
  it("says both above the signers, where they are read before Next is pressed", () => {
    const page = html({ documents, signers, placesWaiting: true }, { aiOn: true }, [{ key: "k", documentId: "d1", who: "Witness", page: 2, lines: [] }]);
    for (const line of ["Nobody signs here yet", "Next suggests where"]) expect(page.indexOf(line)).toBeLessThan(page.indexOf("Everyone at once"));
  });

  it("says before it happens that Next places the fields, and what goes to the AI connector", () => {
    expect(html({ documents, signers, placesWaiting: true }, { aiOn: true })).toContain("Next suggests where each person signs. Uses your AI connector: sends page text and signer names.");
    expect(html({ documents, signers, placesWaiting: true })).toContain("Next suggests where each person signs. No AI connector is set up, so the standard placement is used.");
    expect(html({ documents, signers }, { aiOn: true })).not.toContain("Next suggests");
  });
});
