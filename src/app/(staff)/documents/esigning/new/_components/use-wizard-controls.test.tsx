import { beforeEach, describe, expect, it, vi } from "vitest";
import { addDocumentAction } from "../actions/add-document-action";
import { renameDraftAction } from "../actions/rename-draft-action";
import { uploadDocumentAction, type UploadOutcome } from "../actions/upload-document-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { useWizardControls } from "./use-wizard-controls";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
// Stand-ins for React's hooks, so a test can call the hook again to read the new state, and can leave the wizard.
const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, cleanups: [] as (() => void)[] }));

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
    useEffect: (effect: () => void | (() => void)) => {
      const cleanup = effect();
      if (cleanup) hooks.cleanups.push(cleanup);
    },
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/add-sharepoint-documents-action", () => ({
  addSharePointDocumentsAction: vi.fn(async () => ({ ok: true, envelopeId: "e1", added: [], failed: [] })),
}));
vi.mock("../actions/add-document-action", () => ({ addDocumentAction: vi.fn() }));
vi.mock("../actions/auto-place-action", () => ({ autoPlaceAction: vi.fn() }));
vi.mock("../actions/rename-draft-action", () => ({ renameDraftAction: vi.fn(async () => ({ ok: true })) }));
vi.mock("../actions/remove-document-action", () => ({ removeDocumentAction: vi.fn() }));
vi.mock("../actions/save-delivery-action", () => ({ saveDeliveryAction: vi.fn() }));
vi.mock("../actions/set-document-visibility-action", () => ({ setDocumentVisibilityAction: vi.fn() }));
vi.mock("../actions/update-draft-company-action", () => ({ updateDraftCompanyAction: vi.fn() }));
vi.mock("../actions/save-fields-action", () => ({ saveFieldsAction: vi.fn() }));
vi.mock("../actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../actions/upload-document-action", () => ({ uploadDocumentAction: vi.fn() }));
vi.mock("../actions/validate-envelope-action", () => ({ validateEnvelopeAction: vi.fn() }));
vi.mock("./save-signers-step", () => ({ saveSignersStep: vi.fn() }));

// With React stood in for, the hook is an ordinary function the test calls again after each change.
const controlsOf = useWizardControls;
const initial = initialWizardState(null, null);
const pdf = (name: string) => new File(["%PDF"], name, { type: "application/pdf" });
const added: UploadOutcome = { ok: true, name: "a.pdf", envelopeId: "e1", envelopeDocumentId: "d1", pageCount: 1, hash: "zz" };

describe("useWizardControls", () => {
  const render = () => {
    hooks.next = 0;
    return controlsOf({ initial, pickers: {} as never, prefill: null, backHref: "/companies/c1?tab=signing" });
  };
  const leave = () => hooks.cleanups.forEach((cleanup) => cleanup());

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.cleanups.length = 0;
    router.replace.mockClear();
    vi.mocked(renameDraftAction).mockClear();
    vi.mocked(uploadDocumentAction).mockReset().mockResolvedValue(added);
    vi.mocked(addDocumentAction).mockReset().mockResolvedValue({ ok: true, envelopeId: "e1", envelopeDocumentId: "d9", pageCount: 1, hash: "zz" });
  });

  it("saves a new title on a saved draft", async () => {
    hooks.next = 0;
    const ctl = controlsOf({ initial: { ...initial, envelopeId: "e9", title: "Old" }, pickers: {} as never, prefill: null });
    await ctl.renameTitle(" New ");
    expect(renameDraftAction).toHaveBeenCalledWith({ envelopeId: "e9", title: "New" });
  });

  it("keeps ?back= in the wizard address after the first save", async () => {
    await render().addPicked({ source: "VAULT", id: "v1", name: "Loan.pdf", companyId: null, companyName: null });
    expect(router.replace).toHaveBeenCalledWith(
      "/documents/esigning/new?envelope=e1&back=%2Fcompanies%2Fc1%3Ftab%3Dsigning",
      { scroll: false },
    );
  });

  it("adds several PDFs to one draft and writes the address once", async () => {
    const sent: unknown[] = [];
    vi.mocked(uploadDocumentAction).mockImplementation(async (form: FormData) => {
      sent.push(form.get("envelopeId"));
      return added;
    });
    await render().uploadFiles([pdf("a.pdf"), pdf("b.pdf")]);
    expect(sent).toEqual(["", "e1"]);
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("sends no more files and does not pull the person back once they have left", async () => {
    vi.mocked(uploadDocumentAction).mockImplementation(async () => {
      leave();
      return added;
    });
    await render().uploadFiles([pdf("a.pdf"), pdf("b.pdf")]);
    expect(uploadDocumentAction).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it.each(["addPicked", "addFromSharePoint", "goTo"] as const)("clears the failed-file lines on %s", async (action) => {
    await render().uploadFiles([new File(["x"], "a.docx")]);
    expect(render().uploadFailures).toHaveLength(1);
    const ctl = render();
    if (action === "addPicked") await ctl.addPicked({ source: "VAULT", id: "v1", name: "Loan.pdf", companyId: null, companyName: null });
    else if (action === "addFromSharePoint") await ctl.addFromSharePoint([{ id: "s1", name: "Loan.pdf" }]);
    else {
      vi.stubGlobal("window", { scrollTo: () => undefined });
      ctl.goTo(2);
      vi.unstubAllGlobals();
    }
    expect(render().uploadFailures).toEqual([]);
  });

  it("does not move on from the stepper while files are being added", async () => {
    let finish: (value: UploadOutcome) => void = () => undefined;
    vi.mocked(uploadDocumentAction).mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const running = render().uploadFiles([pdf("a.pdf")]);
    await render().stepTo(2);
    expect(render().state.step).toBe(1);
    finish(added);
    await running;
  });

  it("follows the next draft when a failed first add left one behind", async () => {
    vi.mocked(addDocumentAction)
      .mockResolvedValueOnce({ ok: false, error: "Could not add it", fieldErrors: {}, envelopeId: "e1" })
      .mockResolvedValueOnce({ ok: true, envelopeId: "e2", envelopeDocumentId: "d2", pageCount: 1, hash: "zz" });
    const pick = { source: "VAULT" as const, id: "v1", name: "Loan.pdf", companyId: null, companyName: null };
    await render().addPicked(pick);
    await render().addPicked(pick);
    expect(router.replace).toHaveBeenLastCalledWith(expect.stringContaining("envelope=e2&"), { scroll: false });
  });

  it("drops the access code problem once the wizard is back on the signing link only", () => {
    const controls = render();
    const signer = { id: "r1", name: "Mei Ling", email: "", role: "Director", group: "A" };
    controls.update({ signers: [signer] as never, delivery: { ...initial.delivery, access: "code" } });
    expect(render().problems.map((problem) => problem.code)).toContain("ACCESS_CODE_EMAIL_REQUIRED");
    render().update({ delivery: { ...initial.delivery, access: "link" } });
    expect(render().problems).toEqual([]);
  });
});
