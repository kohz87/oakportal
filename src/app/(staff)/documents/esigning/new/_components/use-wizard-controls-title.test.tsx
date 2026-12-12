import { describe, expect, it, vi } from "vitest";
import { renameDraftAction } from "../actions/rename-draft-action";
import { uploadDocumentAction } from "../actions/upload-document-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { useWizardControls } from "./use-wizard-controls";

// There is no browser here, so state is kept in this list: calling the hook again reads what its saves have set.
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
vi.mock("../actions/set-document-visibility-action", () => ({ setDocumentVisibilityAction: vi.fn() }));
vi.mock("../actions/update-draft-company-action", () => ({ updateDraftCompanyAction: vi.fn() }));
vi.mock("../actions/save-fields-action", () => ({ saveFieldsAction: vi.fn() }));
vi.mock("../actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../actions/validate-envelope-action", () => ({ validateEnvelopeAction: vi.fn() }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

const initial = { ...initialWizardState(null, null), envelopeId: "e1", title: "Old" };

function Probe() {
  hooks.index = 0;
  return useWizardControls({ initial, pickers: {} as never, prefill: null });
}

describe("useWizardControls and the title", () => {
  it("flags a title save on its own, leaving the controls and another running save alone", async () => {
    hooks.cells = [];
    let release: (value: { ok: true }) => void = () => {};
    // The upload never finishes, so it is still running when the title save does.
    vi.mocked(uploadDocumentAction).mockReturnValue(new Promise(() => {}));
    vi.mocked(renameDraftAction).mockReturnValue(new Promise((resolve) => (release = resolve)));

    // The box keeps what is typed in the wizard state; leaving it saves.
    Probe().update({ title: "New" });
    const saving = Probe().renameTitle("New");
    expect([Probe().busy, Probe().savingTitle]).toEqual([null, true]);
    void Probe().uploadFiles([new File(["x"], "a.pdf")]);
    release({ ok: true });
    await saving;
    expect([Probe().busy, Probe().savingTitle, Probe().state.title]).toEqual(["upload", false, "New"]);
  });

  it("shows a refused title as the wizard's error", async () => {
    hooks.cells = [];
    vi.mocked(renameDraftAction).mockResolvedValue({ ok: false, error: "Only a draft can be changed.", fieldErrors: {} });
    await Probe().renameTitle("New");
    expect([Probe().error, Probe().state.title, Probe().savingTitle]).toEqual(["Only a draft can be changed.", "Old", false]);
  });
});
