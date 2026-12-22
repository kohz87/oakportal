import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDocumentAction } from "../actions/add-document-action";
import { removeDocumentAction } from "../actions/remove-document-action";
import { updateDraftCompanyAction } from "../actions/update-draft-company-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardSigner, WizardState } from "../_lib/wizard-types";
import { useWizardControls } from "./use-wizard-controls";

// Stand-ins for React's hooks, so the test can call the hook again to read what its saves have set.
const hooks = vi.hoisted(() => ({ cells: [] as unknown[], index: 0 }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => {
    const at = hooks.index++;
    if (!(at in hooks.cells)) hooks.cells[at] = typeof initial === "function" ? initial() : initial;
    return [hooks.cells[at], (next: unknown) => (hooks.cells[at] = typeof next === "function" ? next(hooks.cells[at]) : next)];
  },
  useRef: (value: unknown) => ({ current: value }),
  useEffect: () => {},
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/rename-draft-action", () => ({ renameDraftAction: vi.fn() }));
vi.mock("../actions/upload-document-action", () => ({ uploadDocumentAction: vi.fn() }));
vi.mock("../actions/add-sharepoint-documents-action", () => ({ addSharePointDocumentsAction: vi.fn() }));
vi.mock("../actions/add-document-action", () => ({ addDocumentAction: vi.fn() }));
vi.mock("../actions/auto-place-action", () => ({ autoPlaceAction: vi.fn() }));
vi.mock("../actions/remove-document-action", () => ({ removeDocumentAction: vi.fn() }));
vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("../actions/set-document-order-action", () => ({ setDocumentOrderAction: vi.fn() }));
vi.mock("../actions/set-document-visibility-action", () => ({ setDocumentVisibilityAction: vi.fn() }));
vi.mock("../actions/update-draft-company-action", () => ({ updateDraftCompanyAction: vi.fn() }));
vi.mock("../actions/save-fields-action", () => ({ saveFieldsAction: vi.fn() }));
vi.mock("../actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../actions/save-title-draft-action", () => ({ saveTitleDraftAction: vi.fn() }));
vi.mock("../actions/validate-envelope-action", () => ({ validateEnvelopeAction: vi.fn() }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

const officer: WizardSigner = { id: "r1", name: "Mei Ling", role: "Director", email: "", address: "", contactId: "k1", officerId: "o1", group: "A" };

let initial: WizardState;
function Probe() {
  hooks.index = 0;
  return useWizardControls({ initial, pickers: { alwaysCc: [] } as never, prefill: null });
}
const pick = { source: "VAULT" as const, id: "v1", name: "Loan.pdf", companyId: "c2", companyName: "Kopi Lane Pte. Ltd." };

describe("useWizardControls and the company", () => {
  beforeEach(() => {
    hooks.cells = [];
    vi.mocked(removeDocumentAction).mockReset().mockResolvedValue({ ok: true });
    vi.mocked(updateDraftCompanyAction).mockReset().mockResolvedValue({ ok: true, clearedRecipientIds: ["r1"] });
    vi.mocked(addDocumentAction).mockReset().mockResolvedValue({ ok: true, envelopeId: "e1", envelopeDocumentId: "d9", pageCount: 1, hash: "zz" });
    initial = {
      ...initialWizardState("c1", "Old Pte. Ltd."),
      envelopeId: "e1",
      title: "Pack",
      documents: [["theirs", "c1"], ["upload", null]].map(([id, companyId]) => ({
        envelopeDocumentId: id!,
        name: id!,
        pageCount: 1, hash: "zz",
        sourceLabel: "Upload",
        sourceId: null,
        visibility: "EVERYONE" as const,
        companyId: companyId ?? null,
      })),
      signers: [officer],
    };
  });

  it("asks before changing the company when its documents are in the envelope", async () => {
    await Probe().changeCompany({ id: "c2", name: "New" });
    expect(updateDraftCompanyAction).not.toHaveBeenCalled();
    expect(Probe().companyChoice?.documents.map((item) => item.envelopeDocumentId)).toEqual(["theirs"]);
  });

  it("keeps the documents, and drops the ids the server cleared", async () => {
    await Probe().changeCompany({ id: "c2", name: "New" });
    await Probe().confirmCompany(false);
    expect(removeDocumentAction).not.toHaveBeenCalled();
    expect(Probe().state.companyId).toBe("c2");
    expect(Probe().state.signers[0]).toMatchObject({ contactId: null, officerId: null, name: "Mei Ling" });
  });

  it("removes only the old company's documents when asked to", async () => {
    await Probe().changeCompany({ id: "c2", name: "New" });
    await Probe().confirmCompany(true);
    expect(removeDocumentAction).toHaveBeenCalledTimes(1);
    expect(removeDocumentAction).toHaveBeenCalledWith({ envelopeId: "e1", envelopeDocumentId: "theirs" });
    expect(Probe().state.documents.map((item) => item.envelopeDocumentId)).toEqual(["upload"]);
  });

  it("takes on the company of the first document of an ad hoc envelope, and says so", async () => {
    initial = { ...initialWizardState(null, null) };
    await Probe().addPicked(pick);
    expect(addDocumentAction).toHaveBeenCalledWith(expect.objectContaining({ companyId: "c2" }));
    expect(Probe().state.companyId).toBe("c2");
    expect(Probe().note).toBe("Company set to Kopi Lane, from the first document.");
  });

  it("sends a title typed before the first document with that add", async () => {
    initial = { ...initialWizardState(null, null) };
    Probe().update({ title: "Board pack" });
    await Probe().addPicked(pick);
    expect(addDocumentAction).toHaveBeenCalledWith(expect.objectContaining({ title: "Board pack" }));
    expect(Probe().state.title).toBe("Board pack");
  });
});
