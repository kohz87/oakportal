import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { renameDraftAction } from "../actions/rename-draft-action";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { useWizardControls } from "./use-wizard-controls";
import type { WizardControls } from "./wizard-controls";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/add-sharepoint-documents-action", () => ({ addSharePointDocumentsAction: vi.fn() }));
vi.mock("../actions/add-document-action", () => ({
  addDocumentAction: vi.fn(async () => ({ ok: true, envelopeId: "e1", envelopeDocumentId: "d1", pageCount: 1 })),
}));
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

function Probe({ out }: { out: { ctl?: WizardControls } }) {
  out.ctl = useWizardControls({
    initial: initialWizardState(null, null),
    pickers: {} as never,
    prefill: null,
    backHref: "/companies/c1?tab=signing",
  });
  return null;
}

describe("useWizardControls", () => {
  it("saves a new title on a saved draft", async () => {
    const out: { ctl?: WizardControls } = {};
    function Saved() {
      out.ctl = useWizardControls({ initial: { ...initialWizardState(null, null), envelopeId: "e9", title: "Old" }, pickers: {} as never, prefill: null });
      return null;
    }
    renderToStaticMarkup(<Saved />);
    await out.ctl!.renameTitle(" New ");
    expect(renameDraftAction).toHaveBeenCalledWith({ envelopeId: "e9", title: "New" });
  });

  it("keeps ?back= in the wizard address after the first save", async () => {
    const out: { ctl?: WizardControls } = {};
    renderToStaticMarkup(<Probe out={out} />);
    const ctl = out.ctl;
    if (!ctl) throw new Error("the hook did not render");
    await ctl.addPicked({ source: "VAULT", id: "v1", name: "Loan.pdf", companyId: null, companyName: null });
    expect(router.replace).toHaveBeenCalledWith(
      "/documents/esigning/new?envelope=e1&back=%2Fcompanies%2Fc1%3Ftab%3Dsigning",
      { scroll: false },
    );
  });
});
