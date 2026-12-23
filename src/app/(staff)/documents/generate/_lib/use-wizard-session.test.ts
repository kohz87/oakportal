import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWizardSession, type WizardSessionOptions } from "./use-wizard-session";
import { wizardSessionKey } from "./wizard-session-key";
import { INITIAL_WIZARD_STATE, type WizardCompany, type WizardState, type WizardTemplate } from "./wizard-types";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});

const SCOPE = "ZZ-USER-1:ZZ-WS-1";
const KEY = wizardSessionKey(SCOPE);

const template: WizardTemplate = {
  id: "ZZ-TPL-1",
  name: "ZZ UX TEST Template",
  category: "Test",
  placeholderKeys: [],
  fieldSpecs: [],
  wordTemplate: false,
  wordFileMissing: false,
};
const company: WizardCompany = { id: "ZZ-CO-1", name: "ZZ UX TEST Company", uen: "ZZ-UEN-0001" };

// A batch with something chosen, so it is kept (an empty batch is never kept).
const batch: WizardState = { ...INITIAL_WIZARD_STATE, step: 2, templateIds: [template.id], companyIds: [company.id] };

function fakeStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void values.set(key, value)),
    removeItem: vi.fn((key: string) => void values.delete(key)),
  };
}

describe("useWizardSession", () => {
  let storage: ReturnType<typeof fakeStorage>;
  let onRestore: (state: WizardState, draftId: string | null) => void;

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    onRestore = vi.fn();
  });

  function options(overrides: Partial<WizardSessionOptions> = {}): WizardSessionOptions {
    return {
      scope: SCOPE,
      restore: false,
      started: false,
      state: batch,
      draftId: null,
      templates: [template],
      companies: [company],
      onRestore,
      isUnsaved: () => false,
      ...overrides,
    };
  }

  // The first call reads storage and marks the page ready; the second call (a re-render) writes or removes the kept batch.
  function useSessionTwice(overrides: Partial<WizardSessionOptions> = {}) {
    hooks.next = 0;
    useWizardSession(options(overrides));
    hooks.next = 0;
    const lost = useWizardSession(options(overrides));
    // The tab's copy is written when the typing rests.
    vi.runAllTimers();
    return lost;
  }
  // Called inside tests and helpers, which are no components.
  const renderTwice = useSessionTwice;

  beforeEach(() => {
    vi.useFakeTimers();
    storage = fakeStorage();
    vi.stubGlobal("window", { sessionStorage: storage, addEventListener: () => undefined, removeEventListener: () => undefined });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("a kept batch with a saved draft", () => {
    const kept = JSON.stringify({ state: { ...batch, personAnswers: {} }, draftId: "ZZ-DRAFT-1" });

    it("holds work the draft has not: it comes back with its draft, also when that draft is opened, but not for another one", () => {
      const open = (more: Partial<WizardSessionOptions>) => {
        hooks.slots.length = 0;
        onRestore = vi.fn();
        storage = fakeStorage({ [KEY]: kept });
        vi.stubGlobal("window", { sessionStorage: storage, addEventListener: () => undefined, removeEventListener: () => undefined });
        renderTwice(more);
        // Both renders run the effect here; in the page it runs once.
        return [...new Set(vi.mocked(onRestore).mock.calls.map(([, id]) => id))];
      };
      expect(open({ restore: true })).toEqual(["ZZ-DRAFT-1"]);
      expect(open({ resumeId: "ZZ-DRAFT-1", draftId: "ZZ-DRAFT-1" })).toEqual(["ZZ-DRAFT-1"]);
      expect(open({ resumeId: "ZZ-DRAFT-2", draftId: "ZZ-DRAFT-2" })).toEqual([]);
    });

    it("is written while something is not saved yet, and removed once it is", () => {
      renderTwice({ draftId: "ZZ-DRAFT-1", isUnsaved: () => true });
      expect(JSON.parse(storage.values.get(KEY)!)).toMatchObject({ draftId: "ZZ-DRAFT-1" });
      renderTwice({ draftId: "ZZ-DRAFT-1" });
      expect(storage.values.has(KEY)).toBe(false);
    });

    // Saving a copy that lacks the answers about people would erase them from the draft.
    it("is not written when it would lack something: leaving asks first instead", () => {
      const state = { ...batch, personAnswers: { "ZZ-CO-1": { director: { zz: { shares: "10" } } } } };
      expect(renderTwice({ draftId: "ZZ-DRAFT-1", isUnsaved: () => true, state })).toBeFalsy();
      expect(storage.values.has(KEY)).toBe(false);
      expect(renderTwice({ draftId: "ZZ-DRAFT-1", isUnsaved: () => true, state })).toBe(true);
    });
  });

  describe("a kept batch with no saved draft", () => {
    it("is restored as before", () => {
      storage = fakeStorage({ [KEY]: JSON.stringify({ state: { ...batch, personAnswers: {} }, draftId: null }) });
      vi.stubGlobal("window", { sessionStorage: storage, addEventListener: () => undefined, removeEventListener: () => undefined });
      renderTwice({ restore: true, draftId: null });
      expect(onRestore).toHaveBeenCalledWith(expect.objectContaining({ templateIds: [template.id] }), null);
    });

    it("is written to the tab when the batch is not empty", () => {
      renderTwice({ draftId: null });
      expect(storage.setItem).toHaveBeenCalledWith(KEY, expect.any(String));
      const written = JSON.parse(storage.setItem.mock.calls.at(-1)![1] as string);
      expect(written.state.templateIds).toEqual([template.id]);
      expect(written.state.personAnswers).toEqual({});
    });
  });
});
