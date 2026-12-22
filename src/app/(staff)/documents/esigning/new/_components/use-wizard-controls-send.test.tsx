import { beforeEach, describe, expect, it, vi } from "vitest";
import { DOCUMENTS_CHANGED_MESSAGE } from "@/lib/esigning/documents-changed-message";
import { autoPlaceAction } from "../actions/auto-place-action";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import { useWizardControls } from "./use-wizard-controls";

// Sending once, undo and redo of field edits, and undo after auto-placing, through the whole set of wizard controls.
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

const controlsOf = useWizardControls;
const placed: Omit<WizardField, "key"> = { documentId: "d1", page: 1, signerId: "a", kind: "SIGNATURE", rect: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 }, required: true, label: "" };
const sent = { ok: true as const, sent: true, emailFailed: [], emailMaybeSent: [], problems: [] };

function wizard(extra: Partial<WizardState>) {
  const initial: WizardState = {
    ...initialWizardState(null, null),
    envelopeId: "e1",
    title: "Lease pack",
    documents: [{ envelopeDocumentId: "d1", name: "Lease", pageCount: 2, hash: "zz", sourceLabel: "", sourceId: null, visibility: "EVERYONE", companyId: null }],
    ...extra,
  };
  return () => {
    hooks.next = 0;
    return controlsOf({ initial, pickers: {} as never, prefill: null });
  };
}

beforeEach(() => {
  hooks.slots.length = 0;
  router.push.mockClear();
  vi.mocked(sendEnvelopeAction).mockReset();
  vi.mocked(saveFieldsAction).mockClear();
  vi.stubGlobal("window", { scrollTo: vi.fn() });
});

describe("sending from the review step", () => {
  it("sends once for two presses, and stays busy while the sent page opens", async () => {
    vi.mocked(sendEnvelopeAction).mockResolvedValue(sent as never);
    const render = wizard({ step: 5 });
    const ctl = render();
    await Promise.all([ctl.send(), ctl.send()]);
    expect(sendEnvelopeAction).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/documents/esigning/e1?sent=1");
    await render().send();
    expect(sendEnvelopeAction).toHaveBeenCalledTimes(1);
  });

  it("says what happened when the call fails, keeps everything, and lets the person try again", async () => {
    vi.mocked(sendEnvelopeAction).mockRejectedValueOnce(new Error("offline")).mockResolvedValue(sent as never);
    const render = wizard({ step: 5, fields: [{ key: "1", ...placed }] });
    await render().send();
    const after = render();
    expect(after.error).toContain("We could not confirm that the envelope was sent.");
    expect(after.busy).toBeNull();
    expect(after.state.fields).toEqual([{ key: "1", ...placed }]);
    await after.send();
    expect(sendEnvelopeAction).toHaveBeenCalledTimes(2);
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("says it was not sent when there are problems to fix", async () => {
    vi.mocked(sendEnvelopeAction).mockResolvedValue({ ok: true, sent: false, problems: [{ code: "NO_SIGNERS", message: "Add a signer." }] } as never);
    const render = wizard({ step: 5 });
    await render().send();
    expect(render().error).toBe("Not sent. Fix the problems listed.");
    expect(render().busy).toBeNull();
  });
});

describe("the documents the page showed", () => {
  it("go along with each save of the boxes and with the send, and a refusal keeps the sentence the reload button goes by", async () => {
    vi.mocked(sendEnvelopeAction).mockResolvedValue({ ok: false, error: DOCUMENTS_CHANGED_MESSAGE, fieldErrors: {} } as never);
    const render = wizard({ step: 5 });
    await render().send();
    expect(vi.mocked(sendEnvelopeAction).mock.lastCall![0]).toMatchObject({ seen: { d1: "zz" } });
    expect(render().error).toBe("Not sent. " + DOCUMENTS_CHANGED_MESSAGE);
    expect(render().busy).toBeNull();
    hooks.slots.length = 0;
    const fields = wizard({ step: 3 });
    fields().setFields([{ key: "1", ...placed }], true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(vi.mocked(saveFieldsAction).mock.lastCall![0]).toMatchObject({ seen: { d1: "zz" } });
  });
});

describe("undo and redo on the fields step", () => {
  const keys = (render: ReturnType<typeof wizard>) => render().state.fields.map((item) => item.key);

  it("steps back and forward through edits, saving each, and forgets them on leaving the step", async () => {
    const render = wizard({ step: 3 });
    render().setFields([{ key: "1", ...placed }], true);
    render().setFields([{ key: "1", ...placed }, { key: "2", ...placed }], true);
    render().undo();
    expect(keys(render)).toEqual(["1"]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(vi.mocked(saveFieldsAction).mock.lastCall![0]).toMatchObject({ fields: [{ key: "1" }] });
    render().redo();
    expect(keys(render)).toEqual(["1", "2"]);
    expect(render().canUndo).toBe(true);
    render().goTo(2);
    expect(render().canUndo).toBe(false);
    expect(render().canRedo).toBe(false);
  });

  it("counts a drag as one step, saved when it ends", () => {
    const render = wizard({ step: 3, fields: [{ key: "1", ...placed }] });
    const moved = (x: number) => ({ ...{ key: "1", ...placed }, rect: { ...{ key: "1", ...placed }.rect, x } });
    render().setFields([moved(0.2)], false);
    render().setFields([moved(0.3)], false);
    expect(saveFieldsAction).not.toHaveBeenCalled();
    render().setFields([moved(0.3)], true);
    render().undo();
    expect(render().state.fields[0]!.rect.x).toBe(0.1);
    expect(render().canUndo).toBe(false);
  });
});

describe("undo after Auto-place", () => {
  const mine: WizardField = { key: "local-1", ...placed };
  const saved: WizardField = { key: "db-1", ...placed };
  const added: WizardField = { key: "db-2", ...placed, page: 2 };
  const placeReturns = (fields: WizardField[]) => vi.mocked(autoPlaceAction).mockResolvedValue({ ok: true, fields, notice: "Placed 1 field; check them before sending." });

  it("leaves nothing to undo when nothing was added, and a later save holds each field once", async () => {
    placeReturns([saved]);
    const signers = [{ id: "a", name: "ZZ UX TEST Signer", role: "", email: "", address: "", contactId: null, officerId: null, group: "A" as const }];
    const render = wizard({ step: 3, signers, fields: [mine], selectedFieldKey: "local-1" });
    await render().autoPlace();
    expect(render().canUndo).toBe(false);
    expect(render().state.fields).toEqual([mine]);
    expect(render().state.selectedFieldKey).toBe("local-1");
    await render().stepTo(4);
    expect(vi.mocked(saveFieldsAction).mock.lastCall![0]).toMatchObject({ fields: [{ key: "local-1" }] });
    expect((vi.mocked(saveFieldsAction).mock.lastCall![0] as { fields: unknown[] }).fields).toHaveLength(1);
  });

  it("undoes what was added in one step and shows the page it was on", async () => {
    placeReturns([added, saved]);
    const render = wizard({ step: 3, fields: [mine], page: 1 });
    await render().autoPlace();
    expect(render().state.fields.map((item) => item.key)).toEqual(["local-1", "db-2"]);
    render().undo();
    expect(render().state.fields).toEqual([mine]);
    expect(render().state.page).toBe(2);
    expect(render().canUndo).toBe(false);
  });
});

describe("edits while Auto-place is running", () => {
  const mine: WizardField = { key: "local-1", ...placed };
  const added: WizardField = { key: "db-2", ...placed, page: 2 };

  it("takes none, so nothing is lost when the answer replaces the list, and takes them again after", async () => {
    let answer: (value: { ok: true; fields: WizardField[]; notice: string }) => void = () => {};
    vi.mocked(autoPlaceAction).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const render = wizard({ step: 3, fields: [], signers: [{ id: "a", name: "Mei Ling" }] as never });
    render().setFields([mine], true);
    const running = render().autoPlace();
    // Let the save that comes first finish, so only the call itself is waiting.
    await new Promise((resolve) => setTimeout(resolve, 0));
    vi.mocked(saveFieldsAction).mockClear();
    render().setFields([mine, { key: "local-9", ...placed, page: 2 }], true);
    render().undo();
    expect(render().restoreDeleted({ key: "local-8", ...placed }, 0)).toBe(false);
    expect(render().state.fields).toEqual([mine]);
    expect(saveFieldsAction).not.toHaveBeenCalled();
    answer({ ok: true, fields: [mine, added], notice: "" });
    await running;
    // The same restore is taken once the answer is in.
    expect(render().restoreDeleted({ key: "local-8", ...placed }, 0)).toBe(true);
    render().undo();
    render().undo();
    expect(render().state.fields).toEqual([mine]);
  });

  it("says so when the call fails, and takes edits again", async () => {
    vi.mocked(autoPlaceAction).mockRejectedValue(new Error("offline"));
    const render = wizard({ step: 3, fields: [] });
    await render().autoPlace();
    expect(render().error).toBe("The signature blocks could not be placed. Check your connection and try again.");
    expect(render().busy).toBeNull();
    render().setFields([mine], true);
    expect(render().state.fields).toEqual([mine]);
  });
});

describe("Auto-place saves the fields first", () => {
  const mine: WizardField = { key: "local-1", ...placed };

  beforeEach(() => vi.mocked(autoPlaceAction).mockReset());

  it("saves what is on screen before it asks, and resolves to the line to show", async () => {
    vi.mocked(autoPlaceAction).mockResolvedValue({ ok: true, fields: [mine], notice: "Placed 1 field; check them before sending." });
    const render = wizard({ step: 3, fields: [mine] });
    await expect(render().autoPlace()).resolves.toBe("Placed 1 field; check them before sending.");
    expect(vi.mocked(saveFieldsAction).mock.invocationCallOrder[0]!).toBeLessThan(vi.mocked(autoPlaceAction).mock.invocationCallOrder[0]!);
    expect(vi.mocked(saveFieldsAction).mock.calls[0]![0]).toMatchObject({ fields: [{ key: "local-1" }] });
  });

  it("asks nothing when the save fails", async () => {
    vi.mocked(saveFieldsAction).mockRejectedValueOnce(new Error("offline"));
    const render = wizard({ step: 3, fields: [mine] });
    await expect(render().autoPlace()).resolves.toBeNull();
    expect(autoPlaceAction).not.toHaveBeenCalled();
    expect(render().busy).toBeNull();
    expect(render().state.fields).toEqual([mine]);
  });
});
