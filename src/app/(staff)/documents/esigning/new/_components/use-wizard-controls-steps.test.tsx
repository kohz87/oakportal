import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeWaitingFieldsAction } from "../actions/place-waiting-fields-action";
import { renameDraftAction } from "../actions/rename-draft-action";
import { saveDeliveryAction } from "../actions/save-delivery-action";
import { validateEnvelopeAction } from "../actions/validate-envelope-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardField, WizardSigner, WizardState } from "../_lib/wizard-types";
import { canOpenStep } from "../_lib/can-open-step";
import { useWizardControls } from "./use-wizard-controls";
import { saveSignersStep } from "./save-signers-step";

// Moving between the wizard's steps: the stepper, the saves on the way, and what is refused. Same harness as use-wizard-controls-send.test.tsx.
const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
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
    useEffect: (effect: () => void) => void effect(),
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/add-sharepoint-documents-action", () => ({ addSharePointDocumentsAction: vi.fn() }));
vi.mock("../actions/add-document-action", () => ({ addDocumentAction: vi.fn() }));
vi.mock("../actions/auto-place-action", () => ({ autoPlaceAction: vi.fn() }));
vi.mock("../actions/place-waiting-fields-action", () => ({ placeWaitingFieldsAction: vi.fn() }));
vi.mock("../actions/rename-draft-action", () => ({ renameDraftAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("../actions/remove-document-action", () => ({ removeDocumentAction: vi.fn() }));
vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("../actions/set-document-visibility-action", () => ({ setDocumentVisibilityAction: vi.fn() }));
vi.mock("../actions/update-draft-company-action", () => ({ updateDraftCompanyAction: vi.fn() }));
vi.mock("../actions/save-fields-action", () => ({ saveFieldsAction: vi.fn(async () => ({ ok: true, problems: [], warnings: [] })) }));
vi.mock("../actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../actions/upload-document-action", () => ({ uploadDocumentAction: vi.fn() }));
vi.mock("../actions/validate-envelope-action", () => ({ validateEnvelopeAction: vi.fn(async () => ({ ok: true, problems: [], warnings: [] })) }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

const signer: WizardSigner = {
  id: "a",
  name: "ZZ UX TEST Signer",
  role: "Director",
  email: "signer@example.com",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
};
const placed: Omit<WizardField, "key"> = { documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "" };

beforeEach(() => {
  hooks.slots.length = 0;
  vi.clearAllMocks();
  // A queued one-off answer that a test did not use must not reach the next one.
  vi.mocked(saveSignersStep).mockReset();
  vi.mocked(saveDeliveryAction).mockReset();
  vi.stubGlobal("window", { scrollTo: vi.fn() });
  vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: ["rec-1"] });
  vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: true } as never);
});

describe("the stepper", () => {
  function wizard(extra: Partial<WizardState>) {
    const initial: WizardState = {
      ...initialWizardState(null, null),
      envelopeId: "e1",
      title: "ZZ UX TEST pack",
      documents: [{ envelopeDocumentId: "d1", name: "Lease", pageCount: 2, hash: "zz", sourceLabel: "", sourceId: null, visibility: "EVERYONE", companyId: null }],
      signers: [signer],
      ...extra,
    };
    return () => {
      hooks.next = 0;
      return useWizardControls({ initial, pickers: {} as never, prefill: null });
    };
  }

  it("goes from step 1 to step 3 from the stepper (it did nothing before)", async () => {
    const render = wizard({ step: 1, fields: [{ key: "1", ...placed }] });
    await render().stepTo(3);
    expect(render().state.step).toBe(3);
  });

  // It opened there with nothing checked: a signature block without a signer, or a missing email, was not said.
  it("has a draft that opens at Place fields or at the check looked over at once, and one that opens before them not", () => {
    for (const [step, times] of [[1, 0], [2, 0], [3, 1], [4, 0], [5, 1]] as const) {
      hooks.slots.length = 0;
      vi.mocked(validateEnvelopeAction).mockClear();
      const render = wizard({ step, fields: [{ key: "1", ...placed }] });
      render();
      render();
      expect([step, vi.mocked(validateEnvelopeAction).mock.calls.length]).toEqual([step, times]);
    }
  });

  // The step names a signature block nobody signs, which only a document made here can have.
  it("has a draft with a generated document looked over on Signers too", () => {
    const made = { envelopeDocumentId: "d1", name: "ZZ Resolution", pageCount: 1, hash: "zz", sourceLabel: "Generated", sourceId: null, visibility: "EVERYONE" as const, companyId: null };
    wizard({ step: 2, documents: [made] })();
    expect(validateEnvelopeAction).toHaveBeenCalledTimes(1);
  });

  describe("an envelope made elsewhere without a box, because nobody was known to sign it", () => {
    const NOTICE = "Placed 1 field; check it before sending.";
    const waiting = (extra: Partial<WizardState> = {}) => wizard({ step: 2, fields: [], placesWaiting: true, ...extra });
    beforeEach(() => vi.mocked(placeWaitingFieldsAction).mockReset().mockResolvedValue({ ok: true, fields: [{ key: "f1", ...placed, signerId: "rec-1" }], notice: NOTICE }));

    it("gets its boxes when Signers is left, once, and Place fields says so", async () => {
      const render = waiting({ signers: [{ ...signer, id: "new-1" }] });
      await render().stepTo(3);
      expect(saveSignersStep).toHaveBeenCalledTimes(1);
      expect(placeWaitingFieldsAction).toHaveBeenCalledWith({ envelopeId: "e1" });
      expect([render().state.step, render().state.fields.map(({ signerId }) => signerId), render().placesNote]).toEqual([3, ["rec-1"], NOTICE]);
      await render().stepTo(2);
      await render().stepTo(3);
      expect(placeWaitingFieldsAction).toHaveBeenCalledTimes(1);
    });

    it("keeps waiting while nobody signs, on the way back, and when the signers are refused", async () => {
      const nobody = waiting({ signers: [] });
      await nobody().stepTo(3);
      hooks.slots.length = 0;
      await waiting()().stepTo(1);
      hooks.slots.length = 0;
      vi.mocked(saveSignersStep).mockResolvedValueOnce({ ok: false, error: "Signers refused." });
      const refused = waiting({ signers: [{ ...signer, id: "new-1" }] });
      await refused().stepTo(3);
      expect(placeWaitingFieldsAction).not.toHaveBeenCalled();
      expect(refused().state.placesWaiting).toBe(true);
    });

    it("is left alone when nothing waits", async () => {
      await wizard({ step: 2, fields: [{ key: "1", ...placed }] })().stepTo(3);
      expect(placeWaitingFieldsAction).not.toHaveBeenCalled();
    });
  });

  it("says that places put by guess elsewhere want a look", () => {
    expect(wizard({ step: 3, fields: [{ key: "1", ...placed }], placesSuggested: true })().placesNote).toBe("These places are suggested. Check each one before you send.");
    hooks.slots.length = 0;
    expect(wizard({ step: 3, fields: [{ key: "1", ...placed }] })().placesNote).toBeNull();
  });

  it("reaches every step the stepper offers", async () => {
    for (const target of [2, 3, 4, 5] as const) {
      hooks.slots.length = 0;
      const render = wizard({ step: 1, fields: [{ key: "1", ...placed }] });
      expect(canOpenStep(render().state, target)).toBe(true);
      await render().stepTo(target);
      expect(render().state.step).toBe(target);
    }
  });

  it("still opens step 4 with the message when its delivery settings are refused on the way", async () => {
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: false, error: "Subject is too long.", fieldErrors: {} });
    const render = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    await render().stepTo(4);
    expect(render().state.step).toBe(4);
    expect(render().error).toContain("Subject is too long.");
  });

  it("keeps a message the person cleared on step 4 when moving on to review", async () => {
    const initialDelivery = { ...initialWizardState(null, null).delivery, subject: "ZZ UX TEST subject", message: "" };
    const render = wizard({ step: 4, delivery: initialDelivery, fields: [{ key: "1", ...placed }] });
    await render().stepTo(5);
    expect(saveDeliveryAction).toHaveBeenCalledWith(expect.objectContaining({ delivery: expect.objectContaining({ subject: "ZZ UX TEST subject", message: "" }) }));
  });

  it("ends on step 4 with the message when the review's delivery save is refused from further back", async () => {
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: false, error: "Choose an expiry.", fieldErrors: {} });
    const render = wizard({ step: 2, fields: [{ key: "1", ...placed }] });
    await render().stepTo(5);
    expect(render().state.step).toBe(4);
    expect(render().error).toContain("Choose an expiry.");
  });

  it("goes to step 4, not nowhere, when Next on step 2 is stopped by refused delivery settings", async () => {
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: false, error: "Subject is too long.", fieldErrors: {} });
    const render = wizard({ step: 2, fields: [{ key: "1", ...placed }] });
    render().update({ delivery: { ...render().state.delivery, subject: "ZZ UX TEST long subject" } });
    await render().stepTo(3);
    expect(render().state.step).toBe(4);
    expect(render().error).toContain("Subject is too long.");
  });

  it("does not refill a message the saved draft holds as cleared, coming from step 3", async () => {
    const delivery = { ...initialWizardState(null, null).delivery, subject: "ZZ UX TEST subject", message: "" };
    const render = wizard({ step: 3, delivery, fields: [{ key: "1", ...placed }] });
    await render().stepTo(5);
    expect(saveDeliveryAction).toHaveBeenCalledWith(expect.objectContaining({ delivery: expect.objectContaining({ message: "" }) }));
  });

  it("says a save failed only until something is saved, and not for another error", async () => {
    const render = wizard({ step: 2 });
    render().setError("That document could not be shown.");
    expect(render().saveFailed).toBe(false);
    vi.mocked(saveSignersStep).mockResolvedValueOnce({ ok: false, error: "Signers refused." });
    await render().stepTo(3);
    expect(render().saveFailed).toBe(true);
    await render().stepTo(3);
    expect(render().saveFailed).toBe(false);
  });

  it("says a save failed when it could not be sent at all", async () => {
    vi.mocked(saveSignersStep).mockRejectedValueOnce(new Error("offline"));
    const render = wizard({ step: 2 });
    await render().stepTo(3);
    expect(render().saveFailed).toBe(true);
    expect(render().busy).toBeNull();
  });

  it("does not pass a step that is not reachable", async () => {
    const render = wizard({ step: 1, fields: [] });
    await render().stepTo(4);
    expect(render().state.step).toBe(1);
  });

  it("saves the unsaved signers before jumping, and the fields follow the new ids", async () => {
    const render = wizard({ step: 2, signers: [{ ...signer, id: "new-1" }], fields: [{ key: "1", ...placed, signerId: "new-1" }] });
    await render().stepTo(3);
    expect(saveSignersStep).toHaveBeenCalledTimes(1);
    expect(render().state.step).toBe(3);
    expect(render().state.fields[0]!.signerId).toBe("rec-1");
  });

  it("fills the subject and message, saves delivery and checks the envelope on a jump to step 5", async () => {
    const render = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    await render().stepTo(5);
    expect(saveDeliveryAction).toHaveBeenCalledWith(expect.objectContaining({ delivery: expect.objectContaining({ subject: expect.stringContaining("Lease") }) }));
    expect(validateEnvelopeAction).toHaveBeenCalled();
    expect(render().state.step).toBe(5);
  });

  it("saves on the way back too", async () => {
    const render = wizard({ step: 4, fields: [{ key: "1", ...placed }] });
    render().update({ copyTo: [{ id: "c1", name: "ZZ UX TEST Copy", email: "copy@example.com" }] });
    await render().stepTo(3);
    expect(saveSignersStep).toHaveBeenCalledWith("e1", expect.objectContaining({ copyTo: [expect.objectContaining({ email: "copy@example.com" })] }));
  });

  it("stays when a forward save is refused, and goes back with the message when a backward one is", async () => {
    vi.mocked(saveSignersStep).mockResolvedValueOnce({ ok: false, error: "Signers refused." });
    const forward = wizard({ step: 2 });
    await forward().stepTo(3);
    expect(forward().state.step).toBe(2);
    expect(forward().error).toBe("Signers refused.");

    hooks.slots.length = 0;
    vi.mocked(saveSignersStep).mockResolvedValueOnce({ ok: false, error: "Signers refused." });
    const backward = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    backward().update({ signers: [{ ...signer, name: "ZZ UX TEST Renamed" }] });
    await backward().stepTo(2);
    expect(backward().state.step).toBe(2);
    expect(backward().error).toBe("Signers refused.");
  });

  it("goes back to the step asked for, never forward to the one holding the refused part", async () => {
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: false, error: "Subject is too long.", fieldErrors: {} });
    const render = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    render().update({ delivery: { ...render().state.delivery, subject: "ZZ UX TEST long subject" } });
    await render().stepTo(2);
    expect(render().state.step).toBe(2);
    expect(render().error).toContain("Subject is too long.");
  });

  it("goes back with the message when the title is refused", async () => {
    vi.mocked(renameDraftAction).mockResolvedValueOnce({ ok: false, error: "Give the envelope a title.", fieldErrors: {} });
    const render = wizard({ step: 2 });
    render().update({ title: "" });
    await render().stepTo(1);
    expect(render().state.step).toBe(1);
    expect(render().error).toBe("Give the envelope a title.");
  });

  it("goes back with a message when the save could not be sent", async () => {
    vi.mocked(saveSignersStep).mockRejectedValueOnce(new Error("offline"));
    const render = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    render().update({ signers: [{ ...signer, name: "ZZ UX TEST Renamed" }] });
    await render().stepTo(2);
    expect(render().state.step).toBe(2);
    expect(render().error).toContain("Check your connection");
    expect(render().saveFailed).toBe(true);
  });

  it("counts a title that was typed and not stored as unsaved", () => {
    const render = wizard({ step: 1 });
    expect(render().unsaved).toBe(false);
    render().update({ title: "ZZ UX TEST renamed" });
    expect(render().unsaved).toBe(true);
  });

  it("stamps the time of a save", async () => {
    const render = wizard({ step: 2 });
    expect(render().savedAt).toBeNull();
    await render().stepTo(3);
    expect(render().savedAt).toBeInstanceOf(Date);
    expect(render().unsaved).toBe(false);
  });
});
