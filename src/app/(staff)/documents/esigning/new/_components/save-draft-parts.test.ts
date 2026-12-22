import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveDeliveryAction } from "../actions/save-delivery-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardField, WizardSigner, WizardState } from "../_lib/wizard-types";
import { saveDraftParts, type SaveDraftDeps } from "./save-draft-parts";
import { saveSignersStep } from "./save-signers-step";
import type { WizardStore } from "./wizard-store";

vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

const signer = (id: string): WizardSigner => ({
  id,
  name: "ZZ UX TEST Signer",
  role: "Director",
  email: "signer@example.com",
  address: "",
  contactId: null,
  officerId: null,
  group: "A",
});

const field = (signerId: string): WizardField => ({
  key: "f-" + signerId,
  documentId: "ed-1",
  page: 1,
  signerId,
  kind: "SIGNATURE",
  rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 },
  required: true,
  label: "",
});

// A draft with one saved document, one saved signer and a field for it; the test changes the current state.
function draft(): WizardState {
  return {
    ...initialWizardState(null, null),
    envelopeId: "e1",
    title: "ZZ UX TEST pack",
    documents: [{ envelopeDocumentId: "ed-1", name: "Lease", pageCount: 2, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null }],
    signers: [signer("rec-1")],
    fields: [field("rec-1")],
  };
}

// A fake of the wizard store: the state it holds is the one the save reads.
function fakeStore(current: WizardState): WizardStore {
  return {
    state: current,
    latest: { current },
    left: { current: false },
    busy: null,
    update: vi.fn(),
    setState: vi.fn(),
    setBusy: vi.fn(),
    setError: vi.fn(),
    markSaved: vi.fn(),
    saveTitle: vi.fn(async () => true),
    failSave: vi.fn(),
  };
}

function deps(saved: WizardState): SaveDraftDeps {
  return { saved, persistFields: vi.fn(async () => true) };
}

describe("saveDraftParts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: true });
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: ["rec-1"] });
  });

  it("writes nothing but asks for the title when nothing changed", async () => {
    const state = draft();
    const store = fakeStore(state);
    const d = deps(state);
    const outcome = await saveDraftParts(store, d, "e1");
    expect(outcome).toEqual({ ok: true, envelopeId: "e1" });
    expect(store.saveTitle).toHaveBeenCalledWith("e1", "ZZ UX TEST pack");
    expect(saveSignersStep).not.toHaveBeenCalled();
    expect(d.persistFields).not.toHaveBeenCalled();
    expect(saveDeliveryAction).not.toHaveBeenCalled();
  });

  it("saves signers before fields, with the new ids", async () => {
    const saved = { ...draft(), signers: [], fields: [] };
    const current = draft();
    current.signers = [signer("new-1")];
    current.fields = [field("new-1")];
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: ["rec-1"] });
    const d = deps(saved);
    const outcome = await saveDraftParts(fakeStore(current), d, "e1");
    expect(outcome.ok).toBe(true);
    expect(saveSignersStep).toHaveBeenCalledTimes(1);
    expect(d.persistFields).toHaveBeenCalledWith("e1", [expect.objectContaining({ signerId: "rec-1" })]);
  });

  it("drops the stored fields of a signer who was removed", async () => {
    const saved = { ...draft(), signers: [signer("rec-a"), signer("rec-b")], fields: [field("rec-a"), field("rec-b")] };
    const current = { ...draft(), signers: [signer("rec-a")], fields: [field("rec-a")] };
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: ["rec-a"] });
    const store = fakeStore(current);
    await saveDraftParts(store, deps(saved), "e1");
    expect(store.markSaved).toHaveBeenCalledWith(expect.objectContaining({ fields: [expect.objectContaining({ signerId: "rec-a" })] }));
    const stored = vi.mocked(store.markSaved).mock.calls[0][0] as { fields: WizardField[] };
    expect(stored.fields.map((item) => item.signerId)).toEqual(["rec-a"]);
  });

  it("keeps the fields the server put on a new signer's signature blocks, on screen, as stored, and in the save that follows", async () => {
    const current = { ...draft(), signers: [signer("new-1")], fields: [field("new-1")] };
    const placed = { ...field("rec-1"), key: "placed" };
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: true, ids: ["rec-1"], placed: [placed] });
    const store = fakeStore(current);
    const d = deps({ ...draft(), signers: [], fields: [] });
    await saveDraftParts(store, d, "e1");
    const shown = (vi.mocked(store.setState).mock.calls[0]![0] as (state: WizardState) => WizardState)(current);
    expect(shown.fields.map((one) => one.key)).toEqual(["f-new-1", "placed"]);
    expect(store.markSaved).toHaveBeenCalledWith(expect.objectContaining({ fields: [placed] }));
    expect(d.persistFields).toHaveBeenCalledWith("e1", [expect.objectContaining({ signerId: "rec-1" }), placed]);
  });

  it("saves a forced part even when nothing changed", async () => {
    const state = draft();
    await saveDraftParts(fakeStore(state), deps(state), "e1", { delivery: true });
    expect(saveDeliveryAction).toHaveBeenCalledTimes(1);
  });

  it("stops at the first failure and names the part", async () => {
    const state = draft();
    state.signers = [{ ...signer("new-1"), name: "ZZ UX TEST Other signer" }];
    vi.mocked(saveSignersStep).mockResolvedValue({ ok: false, error: "The signers could not be saved." });
    const d = deps(draft());
    expect(await saveDraftParts(fakeStore(state), d, "e1")).toEqual({
      ok: false,
      part: "recipients",
      message: "The signers could not be saved.",
    });
    expect(d.persistFields).not.toHaveBeenCalled();

    const store = fakeStore(draft());
    vi.mocked(store.saveTitle).mockResolvedValue(false);
    expect(await saveDraftParts(store, deps(draft()), "e1")).toEqual({ ok: false, part: "title", message: null });
  });
});
