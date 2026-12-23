import { beforeEach, describe, expect, it, vi } from "vitest";
import { useBatchDraft, type UseBatchDraftOptions } from "./use-batch-draft";
import { INITIAL_WIZARD_STATE, type WizardState } from "./wizard-types";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
const toast = vi.hoisted(() => vi.fn());
const save = vi.hoisted(() => vi.fn());
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/components/ui", () => ({ useToast: () => ({ toast }) }));
vi.mock("../actions/save-wizard-draft-action", () => ({ saveWizardDraftAction: save }));

const batch: WizardState = { ...INITIAL_WIZARD_STATE, step: 2, templateIds: ["ZZ-TPL-1"], companyIds: ["ZZ-CO-1"] };
const changed: WizardState = { ...batch, step: 1 };

describe("useBatchDraft", () => {
  let onSaved: (id: string) => void;
  let onGone: () => void;

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    hooks.dispatched.length = 0;
    toast.mockReset();
    save.mockReset();
    onSaved = vi.fn();
    onGone = vi.fn();
  });

  // Calls the hook afresh, as a re-render would, so the result shows what it holds now.
  function useBatchDraftFresh(overrides: Partial<UseBatchDraftOptions> = {}) {
    hooks.next = 0;
    return useBatchDraft({ state: batch, draftId: null, resumed: null, onSaved, onGone, ...overrides });
  }

  it("shows no note for a new batch", () => {
    expect(useBatchDraftFresh().note).toBeNull();
  });

  it("saves a new batch with no id, reports the new id and returns true", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1" });
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: undefined, state: expect.objectContaining({ templateIds: ["ZZ-TPL-1"], step: 2 }) }));
    expect(onSaved).toHaveBeenCalledWith("ZZ-DRAFT-1");
    expect(toast).not.toHaveBeenCalled();
  });

  it("sends the id of the draft it is kept in", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1" });
    await useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).save();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: "ZZ-DRAFT-1" }));
  });

  it("says Changes not saved yet once the state differs from the last save", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1" });
    await useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).save();
    expect(useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).note).toMatch(/^Draft saved/);
    expect(useBatchDraftFresh({ draftId: "ZZ-DRAFT-1", state: changed }).note).toBe("Changes not saved yet");
  });

  it("says Draft saved for a resumed batch that has not changed", () => {
    expect(useBatchDraftFresh({ draftId: "ZZ-DRAFT-1", resumed: batch }).note).toBe("Draft saved");
  });

  it("saves the state passed in, not the state on screen, and marks that as saved", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1" });
    const ok = await useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).save(changed);
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ state: expect.objectContaining({ step: 1 }) }));
    expect(useBatchDraftFresh({ draftId: "ZZ-DRAFT-1", state: changed }).note).toMatch(/^Draft saved/);
  });

  it("returns false, shows Not saved and a toast when the save is refused", async () => {
    save.mockResolvedValue({ ok: false, error: "The draft could not be saved.", fieldErrors: {} });
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(false);
    expect(onSaved).not.toHaveBeenCalled();
    expect(useBatchDraftFresh().note).toBe("Not saved");
    expect(toast).toHaveBeenCalledWith("The draft could not be saved.");
  });

  it("forgets a draft the server no longer has, and says how to keep the batch", async () => {
    save.mockResolvedValue({ ok: false, error: "Draft not found.", fieldErrors: {} });
    expect(await useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).save()).toBe(false);
    expect(onGone).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("That saved draft is no longer there. Save & Exit makes a new one.");
  });

  it("keeps the draft for any other refusal", async () => {
    save.mockResolvedValue({ ok: false, error: "The draft could not be saved.", fieldErrors: {} });
    await useBatchDraftFresh({ draftId: "ZZ-DRAFT-1" }).save();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("keeps a saved batch saved when the page fills in the default people, but not after a change of the person's", () => {
    const filled = { people: { "ZZ-CO-1": { director: ["ZZ-P-1"] } } };
    const resumed = { draftId: "ZZ-DRAFT-1", resumed: batch };
    useBatchDraftFresh(resumed).absorb(batch, { ...batch, ...filled });
    expect(useBatchDraftFresh({ ...resumed, state: { ...batch, ...filled } }).note).toBe("Draft saved");
    useBatchDraftFresh({ ...resumed, state: changed }).absorb(changed, { ...changed, ...filled });
    expect(useBatchDraftFresh({ ...resumed, state: { ...changed, ...filled } }).note).toBe("Changes not saved yet");
  });

  it("treats a call that throws as a refused save", async () => {
    save.mockRejectedValue(new Error("network down"));
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(false);
    expect(useBatchDraftFresh().note).toBe("Not saved");
    expect(toast).toHaveBeenCalledWith("The draft could not be saved. Try again.");
  });
});
