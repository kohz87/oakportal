import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveDeliveryAction } from "../actions/save-delivery-action";
import { saveSignersAction } from "../actions/save-signers-action";
import { saveTitleDraftAction } from "../actions/save-title-draft-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import { useSaveAndExit, type SaveAndExitDeps } from "./use-save-and-exit";
import type { WizardStore } from "./wizard-store";

vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("../actions/save-signers-action", () => ({ saveSignersAction: vi.fn() }));
vi.mock("../actions/save-title-draft-action", () => ({ saveTitleDraftAction: vi.fn() }));

const DRAFT_HREF = "/documents/esigning/env-1";

// A draft with one saved document and nothing unsaved.
function draftState(): WizardState {
  return {
    ...initialWizardState(null, null),
    envelopeId: "env-1",
    title: "Loan papers",
    documents: [
      { envelopeDocumentId: "ed-1", name: "Loan", pageCount: 2, hash: "zz", sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE", companyId: null },
    ],
  };
}

// A fake of the wizard store: the state it holds is the one the hook reads and the test changes.
function fakeStore(state: WizardState): WizardStore {
  return {
    state,
    latest: { current: state },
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

function deps(saved: WizardState, backHref = "/documents/esigning"): SaveAndExitDeps {
  return {
    backHref,
    companyPicked: false,
    saved,
    persistFields: vi.fn<(envelopeId: string, fields: WizardField[]) => Promise<boolean>>(async () => true),
    push: vi.fn<(href: string) => void>(),
  };
}

describe("useSaveAndExit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(saveDeliveryAction).mockResolvedValue({ ok: true });
    vi.mocked(saveSignersAction).mockResolvedValue({
      ok: true,
      recipients: [{ id: "rec-1" }],
    } as never);
    vi.mocked(saveTitleDraftAction).mockResolvedValue({ ok: true, envelopeId: "env-new" } as never);
  });

  it("with no draft and nothing typed, only leaves", async () => {
    const state = initialWizardState(null, null);
    const store = fakeStore(state);
    const d = deps(state);
    await useSaveAndExit(store, d).saveAndExit();
    expect(saveTitleDraftAction).not.toHaveBeenCalled();
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("with no draft and a typed title, creates the draft and then leaves", async () => {
    const state = { ...initialWizardState("co-1", "Acme"), title: "  Lease  " };
    const store = fakeStore(state);
    const d = deps(state);
    await useSaveAndExit(store, d).saveAndExit();
    expect(saveTitleDraftAction).toHaveBeenCalledWith({ title: "Lease", companyId: "co-1" });
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("with only a company picked, saves a draft under the placeholder title", async () => {
    const state = initialWizardState("co-2", "Kopi Lane");
    const d = { ...deps(state), companyPicked: true };
    await useSaveAndExit(fakeStore(state), d).saveAndExit();
    expect(saveTitleDraftAction).toHaveBeenCalledWith({ title: "New envelope", companyId: "co-2" });
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("saves unsaved signers and fields with the new ids before leaving", async () => {
    const saved = draftState();
    const state: WizardState = {
      ...saved,
      signers: [
        { id: "new-1", name: "Mei Ling", role: "", email: "mei@example.test", address: "", contactId: null, officerId: null, group: "A" },
      ],
      fields: [
        { key: "f-1", documentId: "ed-1", page: 1, signerId: "new-1", kind: "SIGNATURE", rect: { x: 0, y: 0, width: 0.1, height: 0.05 }, required: true, label: "" },
      ],
    };
    const store = fakeStore(state);
    const d = deps(saved, DRAFT_HREF);
    await useSaveAndExit(store, d).saveAndExit();
    expect(saveSignersAction).toHaveBeenCalledTimes(1);
    expect(d.persistFields).toHaveBeenCalledWith("env-1", [expect.objectContaining({ signerId: "rec-1" })]);
    expect(store.markSaved).toHaveBeenCalledWith(expect.objectContaining({ signers: [expect.objectContaining({ id: "rec-1" })] }));
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("a changed title is renamed on the draft", async () => {
    const saved = draftState();
    const state = { ...saved, title: "Lease papers" };
    const store = fakeStore(state);
    const d = deps(saved, DRAFT_HREF);
    await useSaveAndExit(store, d).saveAndExit();
    expect(store.saveTitle).toHaveBeenCalledWith("env-1", "Lease papers");
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("a failed save stays on the page and shows its message", async () => {
    const saved = draftState();
    const state: WizardState = {
      ...saved,
      signers: [{ id: "new-1", name: "Mei Ling", role: "", email: "", address: "", contactId: null, officerId: null, group: "A" }],
    };
    vi.mocked(saveSignersAction).mockResolvedValue({ ok: false, error: "Nope", fieldErrors: {} } as never);
    const store = fakeStore(state);
    const d = deps(saved, DRAFT_HREF);
    await useSaveAndExit(store, d).saveAndExit();
    expect(store.setError).toHaveBeenLastCalledWith(expect.stringContaining("Nope"));
    expect(store.setBusy).toHaveBeenLastCalledWith(null);
    expect(d.push).not.toHaveBeenCalled();
  });

  it.each(["?back=%2Fdocuments%2Fesigning", "/", "#signers"])("never leaves a draft for its own page, written with %s", async (suffix) => {
    const state = draftState();
    const d = deps(state, DRAFT_HREF + suffix);
    await useSaveAndExit(fakeStore(state), d).saveAndExit();
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });

  it("goes back to where the person came from", async () => {
    const state = draftState();
    const d = deps(state, "/companies/c1?tab=signing");
    await useSaveAndExit(fakeStore(state), d).saveAndExit();
    expect(d.push).toHaveBeenCalledWith("/companies/c1?tab=signing");
  });

  it("a back link to the envelope's own page goes to the list", async () => {
    const state = draftState();
    const store = fakeStore(state);
    const d = deps(state, DRAFT_HREF);
    await useSaveAndExit(store, d).saveAndExit();
    expect(d.push).toHaveBeenCalledWith("/documents/esigning");
  });
});
