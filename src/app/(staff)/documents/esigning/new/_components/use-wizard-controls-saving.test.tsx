import { beforeEach, describe, expect, it, vi } from "vitest";
import { removeDocumentAction } from "../actions/remove-document-action";
import { renameDraftAction } from "../actions/rename-draft-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { setDocumentOrderAction } from "../actions/set-document-order-action";
import { updateDraftCompanyAction } from "../actions/update-draft-company-action";
import { uploadDocumentAction, type UploadOutcome } from "../actions/upload-document-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardState } from "../_lib/wizard-types";
import { saveSignersStep } from "./save-signers-step";
import { useWizardControls } from "./use-wizard-controls";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
// Stand-ins for React's hooks: state and refs live in slots, and effects run on every call.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => {
  const slot = (initial: () => unknown) => {
    const index = hooks.next++;
    if (!(index in hooks.slots)) hooks.slots[index] = initial();
    return index;
  };
  return {
    ...(await original<typeof import("react")>()),
    useState: (initial: unknown) => {
      const index = slot(() => (typeof initial === "function" ? (initial as () => unknown)() : initial));
      const set = (value: unknown) => {
        hooks.slots[index] = typeof value === "function" ? (value as (previous: unknown) => unknown)(hooks.slots[index]) : value;
      };
      return [hooks.slots[index], set];
    },
    useRef: (initial: unknown) => hooks.slots[slot(() => ({ current: initial }))],
    useEffect: (effect: () => void) => {
      effect();
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/add-sharepoint-documents-action", () => ({ addSharePointDocumentsAction: vi.fn() }));
vi.mock("../actions/add-document-action", () => ({ addDocumentAction: vi.fn() }));
vi.mock("../actions/auto-place-action", () => ({ autoPlaceAction: vi.fn() }));
vi.mock("../actions/rename-draft-action", () => ({ renameDraftAction: vi.fn() }));
vi.mock("../actions/remove-document-action", () => ({ removeDocumentAction: vi.fn() }));
vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("../actions/set-document-order-action", () => ({ setDocumentOrderAction: vi.fn() }));
vi.mock("../actions/set-document-visibility-action", () => ({ setDocumentVisibilityAction: vi.fn() }));
vi.mock("../actions/update-draft-company-action", () => ({ updateDraftCompanyAction: vi.fn() }));
vi.mock("../actions/save-fields-action", () => ({ saveFieldsAction: vi.fn() }));
vi.mock("../actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../actions/save-title-draft-action", () => ({ saveTitleDraftAction: vi.fn() }));
vi.mock("../actions/upload-document-action", () => ({ uploadDocumentAction: vi.fn() }));
vi.mock("../actions/validate-envelope-action", () => ({ validateEnvelopeAction: vi.fn() }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

const document = (id: string) => ({
  envelopeDocumentId: id, name: id, pageCount: 9, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE" as const, companyId: null,
});
const officer = { id: "r1", name: "Mei Ling", role: "Director", email: "", address: "", contactId: "k1", officerId: "o1", group: "A" as const };
const draft: WizardState = { ...initialWizardState("c1", "Old Pte. Ltd."), envelopeId: "e1", title: "Pack", documents: [document("a"), document("b")] };

describe("useWizardControls and unsaved work", () => {
  let initial: WizardState;
  // With React stood in for, the hook is an ordinary function the test calls again after each change.
  const controlsOf = useWizardControls;
  const render = () => {
    hooks.next = 0;
    return controlsOf({ initial, pickers: { alwaysCc: [] } as never, prefill: null, backHref: "/companies/c1" });
  };

  beforeEach(() => {
    hooks.slots.length = 0;
    initial = draft;
    router.push.mockClear();
    vi.mocked(renameDraftAction).mockReset().mockResolvedValue({ ok: true });
    vi.mocked(removeDocumentAction).mockReset().mockResolvedValue({ ok: true });
    vi.mocked(setDocumentOrderAction).mockReset().mockResolvedValue({ ok: true });
    vi.mocked(updateDraftCompanyAction).mockReset().mockResolvedValue({ ok: true, clearedRecipientIds: ["r1"] });
    vi.mocked(saveSignersStep).mockReset();
  });

  it("saves a title typed while the first file was on its way", async () => {
    initial = initialWizardState(null, null);
    let answer: (outcome: UploadOutcome) => void = () => {};
    vi.mocked(uploadDocumentAction).mockReset().mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const done = render().uploadFiles([new File(["%PDF"], "scan-001.pdf", { type: "application/pdf" })]);
    render().update({ title: "Board pack" });
    render();
    answer({ ok: true, name: "scan-001.pdf", envelopeId: "e1", envelopeDocumentId: "d1", pageCount: 1, hash: "zz" });
    await done;
    expect(renameDraftAction).toHaveBeenCalledWith({ envelopeId: "e1", title: "Board pack" });
    expect(render().state.title).toBe("Board pack");
    expect(render().dirty).toBe(false);
  });

  it("names a draft that had only a company from its first document", async () => {
    initial = { ...draft, title: "New envelope", documents: [] };
    vi.mocked(uploadDocumentAction).mockReset().mockResolvedValue({ ok: true, name: "Lease.pdf", envelopeId: "e1", envelopeDocumentId: "d1", pageCount: 1, hash: "zz" });
    await render().uploadFiles([new File(["%PDF"], "Lease.pdf", { type: "application/pdf" })]);
    expect(renameDraftAction).toHaveBeenCalledWith({ envelopeId: "e1", title: "Lease" });
    expect(render().state.title).toBe("Lease");
  });

  it("says so when the fields cannot be sent", async () => {
    vi.mocked(saveFieldsAction).mockReset().mockRejectedValue(new Error("offline"));
    render().setFields([], true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(render().error).toBe("The fields could not be saved. Check your connection and try again.");
  });

  it("neither moves on nor sends while the title is refused", async () => {
    initial = { ...draft, signers: [officer] };
    vi.mocked(renameDraftAction).mockResolvedValue({ ok: false, error: "Check the form", fieldErrors: { title: ["Give the envelope a title."] } });
    vi.mocked(sendEnvelopeAction).mockClear();
    render().update({ title: "" });
    await render().stepTo(2);
    expect(render().state.step).toBe(1);
    await render().stepTo(3);
    await render().send();
    expect(saveSignersStep).not.toHaveBeenCalled();
    expect(sendEnvelopeAction).not.toHaveBeenCalled();
    expect(render().error).toBe("Give the envelope a title.");
    expect(render().unsaved).toBe(true);
    expect(render().saveFailed).toBe(true);
    expect(render().busy).toBeNull();
  });

  it("does not call fields the server deleted unsaved work", async () => {
    const field = (key: string, documentId: string, signerId: string) => ({
      key, documentId, signerId, page: 1, kind: "SIGNATURE" as const, rect: { x: 0, y: 0, width: 0.1, height: 0.1 }, required: true, label: "",
    });
    const other = { ...officer, id: "r2", name: "Ravi", contactId: "k2" };
    initial = { ...draft, signers: [officer, other], fields: [field("f1", "a", "r1"), field("f2", "b", "r1"), field("f3", "b", "r2")] };
    await render().removeDocument("a");
    expect(render().dirty).toBe(false);
    // Removing a signer drops their fields on screen at once; saving the signers deletes them on the server.
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: { signers: ["r2"], copyTo: [] } } as never);
    render().update({ signers: [other], fields: render().state.fields.filter((item) => item.signerId === "r2") });
    await render().stepTo(3);
    expect(saveSignersStep).toHaveBeenCalled();
    expect(render().dirty).toBe(false);
  });

  it("stays on the page when the title is refused on Save & Exit", async () => {
    vi.mocked(renameDraftAction).mockResolvedValue({ ok: false, error: "Check the form", fieldErrors: { title: ["Give the envelope a title."] } });
    render().update({ title: "" });
    expect(render().dirty).toBe(true);
    await render().saveAndExit();
    expect(router.push).not.toHaveBeenCalled();
    expect(render().error).toBe("Give the envelope a title.");
    expect(render().busy).toBeNull();
  });

  it("waits for a title save that is already running before leaving", async () => {
    let answer = () => {};
    vi.mocked(renameDraftAction).mockReturnValue(new Promise((resolve) => (answer = () => resolve({ ok: true }))));
    render().update({ title: "New pack" });
    void render().renameTitle("New pack");
    const exit = render().saveAndExit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.push).not.toHaveBeenCalled();
    answer();
    await exit;
    expect(router.push).toHaveBeenCalledWith("/companies/c1");
  });

  it("is usable again, with a message, when a save cannot be sent", async () => {
    vi.mocked(saveSignersStep).mockRejectedValue(new Error("offline"));
    render().update({ signers: [officer] });
    await render().saveAndExit();
    expect(router.push).not.toHaveBeenCalled();
    expect(render().busy).toBeNull();
    expect(render().error).toBe("That did not go through. Check your connection and try again.");
  });

  it("goes back to the first page after a move and after a removal", async () => {
    const onPageFive = { documentIndex: 1, page: 5, selectedFieldKey: "f1" };
    const first = { documentIndex: 0, page: 1, selectedFieldKey: null };
    render().update(onPageFive);
    await render().moveDocument(1, 0);
    expect(render().state).toMatchObject(first);
    render().update(onPageFive);
    await render().removeDocument("b");
    expect(render().state).toMatchObject(first);
  });

  it("does not call the signer links the server cleared unsaved work", async () => {
    initial = { ...draft, documents: [], signers: [officer] };
    await render().changeCompany({ id: "c2", name: "New" });
    expect(render().state.signers[0]).toMatchObject({ contactId: null });
    expect(render().dirty).toBe(false);
  });

  it("warns about a company picked before there is a draft", () => {
    initial = initialWizardState(null, null);
    expect(render().dirty).toBe(false);
    render().update({ companyId: "c2", companyName: "New" });
    expect(render().dirty).toBe(true);
  });
});
