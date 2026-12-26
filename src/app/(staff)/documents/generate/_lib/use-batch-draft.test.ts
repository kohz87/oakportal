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

const kept = new Map<string, string>();
vi.stubGlobal("window", { addEventListener: () => {}, removeEventListener: () => {}, sessionStorage: { setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) } });

const batch: WizardState = { ...INITIAL_WIZARD_STATE, step: 2, templateIds: ["ZZ-TPL-1"], companyIds: ["ZZ-CO-1"] };
const changed: WizardState = { ...batch, step: 1 };

const SAVED = "2026-12-26T01:00:00.000Z";
const RESUMED = { id: "ZZ-DRAFT-1", savedAt: SAVED };

describe("useBatchDraft", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    hooks.dispatched.length = 0;
    toast.mockReset();
    save.mockReset();
  });

  // Calls the hook afresh, as a re-render would, so the result shows what it holds now.
  function useBatchDraftFresh(overrides: Partial<UseBatchDraftOptions> = {}) {
    hooks.next = 0;
    const options = { state: batch, opened: batch, resumed: null, auto: false, ...overrides };
    return useBatchDraft({ latest: () => options.state, newest: { current: () => options.state }, ...options });
  }

  it("shows no note for a new batch", () => {
    expect(useBatchDraftFresh().note).toBeNull();
  });

  it("saves a new batch with no id, reports the new id and returns true", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1", savedAt: SAVED });
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith({ state: expect.objectContaining({ templateIds: ["ZZ-TPL-1"], step: 2 }) });
    expect(useBatchDraftFresh().draftId).toBe("ZZ-DRAFT-1");
    expect(toast).not.toHaveBeenCalled();
  });

  it("sends the id of the draft it is kept in", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1", savedAt: SAVED });
    await useBatchDraftFresh({ resumed: RESUMED }).save();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ id: "ZZ-DRAFT-1", seenAt: SAVED }));
  });

  it("says Changes not saved yet once the state differs from the last save", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1", savedAt: SAVED });
    await useBatchDraftFresh({ resumed: RESUMED }).save();
    expect(useBatchDraftFresh({ resumed: RESUMED }).note).toMatch(/^Draft saved/);
    expect(useBatchDraftFresh({ resumed: RESUMED, state: changed }).note).toBe("Changes not saved yet");
  });

  it("says Draft saved for a resumed batch that has not changed", () => {
    expect(useBatchDraftFresh({ resumed: RESUMED }).note).toBe("Draft saved");
  });

  it("saves the state passed in, not the state on screen, and marks that as saved", async () => {
    save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1", savedAt: SAVED });
    const ok = await useBatchDraftFresh({ resumed: RESUMED }).save(changed);
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ state: expect.objectContaining({ step: 1 }) }));
    expect(useBatchDraftFresh({ resumed: RESUMED, state: changed }).note).toMatch(/^Draft saved/);
  });

  it("returns false, shows Not saved and a toast when the save is refused", async () => {
    save.mockResolvedValue({ ok: false, error: "The draft could not be saved.", fieldErrors: {} });
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(false);
    expect(useBatchDraftFresh().draftId).toBeNull();
    expect(useBatchDraftFresh().note).toBe("Not saved");
    expect(toast).toHaveBeenCalledWith("The draft could not be saved.");
  });

  // Regression: a draft another window had made into documents was forgotten, and the next save made a second one of it without a word.
  it("a draft that is gone is a clash too: nothing more is saved until the person chooses", async () => {
    save.mockResolvedValue({ ok: false, error: "ZZ gone.", fieldErrors: {}, clash: { kind: "gone", madeHref: "/zz" } });
    expect(await useBatchDraftFresh({ resumed: RESUMED }).save()).toBe(false);
    const now = useBatchDraftFresh({ resumed: RESUMED });
    expect([now.clash, now.note, now.draftId]).toEqual([{ kind: "gone", madeHref: "/zz" }, "Not saved", "ZZ-DRAFT-1"]);
    expect(toast).toHaveBeenCalledWith("ZZ gone.");
    now.forget();
    expect([useBatchDraftFresh({ resumed: RESUMED }).clash, useBatchDraftFresh({ resumed: RESUMED }).draftId]).toEqual([null, null]);
  });

  it("keeps the draft for any other refusal", async () => {
    save.mockResolvedValue({ ok: false, error: "The draft could not be saved.", fieldErrors: {} });
    await useBatchDraftFresh({ resumed: RESUMED }).save();
    expect(useBatchDraftFresh({ resumed: RESUMED }).draftId).toBe("ZZ-DRAFT-1");
  });

  it("keeps a saved batch saved when the page fills in the default people, but not after a change of the person's", () => {
    const filled = { people: { "ZZ-CO-1": { director: ["ZZ-P-1"] } } };
    const resumed = { resumed: RESUMED };
    useBatchDraftFresh(resumed).absorb(batch, { ...batch, ...filled });
    expect(useBatchDraftFresh({ ...resumed, state: { ...batch, ...filled } }).note).toBe("Draft saved");
    useBatchDraftFresh({ ...resumed, state: changed }).absorb(changed, { ...changed, ...filled });
    expect(useBatchDraftFresh({ ...resumed, state: { ...changed, ...filled } }).note).toBe("Changes not saved yet");
  });

  it("treats a call that throws as a save that is tried again", async () => {
    save.mockRejectedValue(new Error("network down"));
    const ok = await useBatchDraftFresh().save();
    expect(ok).toBe(false);
    // In the tab until it is saved.
    expect([...kept.keys()]).toEqual(["oakportal.generate-wizard.unsaved..new"]);
    expect(useBatchDraftFresh().note).toBe("Not saved. Trying again by itself.");
    expect(toast).toHaveBeenCalledWith("The draft could not be saved. Try again.");
  });

  it("saves by itself what the person changed, at once after a step, and nothing for a page that was only opened", async () => {
    vi.useFakeTimers();
    try {
      save.mockResolvedValue({ ok: true, id: "ZZ-DRAFT-1", savedAt: SAVED });
      useBatchDraftFresh({ auto: true });
      await vi.advanceTimersByTimeAsync(5000);
      expect(save).not.toHaveBeenCalled();
      useBatchDraftFresh({ auto: true, opened: changed });
      await vi.advanceTimersByTimeAsync(10);
      expect(save).not.toHaveBeenCalled();
      hooks.slots.length = 0;
      useBatchDraftFresh({ auto: true, opened: changed });
      await vi.advanceTimersByTimeAsync(10);
      expect(save).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("never writes over what another window saved, and stops saving by itself", async () => {
    vi.useFakeTimers();
    try {
      save.mockResolvedValue({ ok: false, error: "ZZ changed.", fieldErrors: {}, clash: { kind: "changed", madeHref: null } });
      expect(await useBatchDraftFresh({ resumed: RESUMED, state: changed }).save(changed, true)).toBe(false);
      expect(toast).not.toHaveBeenCalled();
      expect(useBatchDraftFresh({ resumed: RESUMED, state: changed, auto: true }).clash).toEqual({ kind: "changed", madeHref: null });
      await vi.advanceTimersByTimeAsync(5000);
      expect(save).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  // Regression: a step taken in a window that was behind asked which draft goes on, though nothing had been typed there.
  it.each([
    ["only another step", { ...batch, step: 3, sendKey: "ZZ-KEY" } as WizardState, "changed", 1],
    ["words typed", { ...batch, masterValues: { note: "ZZ mine" } }, "changed", 0],
    ["another company picked", { ...batch, companyIds: ["ZZ-CO-2"] }, "changed", 0],
    ["only another step, and the draft is gone", { ...batch, step: 3 } as WizardState, "gone", 0],
  ])("behind another window with %s: the newer one is loaded without asking only when nothing is lost and there is one", async (_name, state, kind, times) => {
    const onBehind = vi.fn();
    save.mockResolvedValue({ ok: false, error: "ZZ", fieldErrors: {}, clash: { kind, madeHref: null } });
    await useBatchDraftFresh({ resumed: RESUMED, state, onBehind }).save(state, true);
    expect(useBatchDraftFresh({ resumed: RESUMED, state, onBehind }).clash?.kind).toBe(kind);
    expect(onBehind).toHaveBeenCalledTimes(times);
  });
});
