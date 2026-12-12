import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { exchangePendingUpload } from "../../_lib/pending-upload";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { StepperStep } from "@/components/ui";
import { NewEnvelopeWizard } from "./NewEnvelopeWizard";

const seen = vi.hoisted(() => ({
  state: null as unknown,
  input: null as { backHref?: string } | null,
  cancel: undefined as string | null | undefined,
  busy: null as string | null,
  steps: [] as readonly StepperStep[],
  uploadFiles: vi.fn(),
  savingTitle: false,
  noteBusy: undefined as string | null | undefined,
}));

// The server renderer skips effects; running them shows what the wizard does when it opens.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (effect: () => void) => {
    effect();
  },
}));
vi.mock("@/components/ui", async (original) => ({
  ...(await original<typeof import("@/components/ui")>()),
  Stepper: ({ steps }: { steps: readonly StepperStep[] }) => {
    seen.steps = steps;
    return null;
  },
}));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./use-wizard-controls", () => ({
  useWizardControls: (input: { backHref?: string }) => {
    seen.input = input;
    return { state: seen.state, busy: seen.busy, savingTitle: seen.savingTitle, error: null, uploadFiles: seen.uploadFiles };
  },
}));
vi.mock("./CancelWizardButton", () => ({
  CancelWizardButton: (props: { backHref?: string }) => {
    seen.cancel = props.backHref;
    return null;
  },
}));
vi.mock("./DraftSavedNote", () => ({
  DraftSavedNote: (props: { busy: string | null }) => {
    seen.noteBusy = props.busy;
    return null;
  },
}));
vi.mock("./StepDocuments", () => ({ StepDocuments: () => null }));
vi.mock("./StepSigners", () => ({ StepSigners: () => null }));
vi.mock("./StepFields", () => ({ StepFields: () => null }));
vi.mock("./StepDelivery", () => ({ StepDelivery: () => null }));
vi.mock("./StepReview", () => ({ StepReview: () => null }));

describe("NewEnvelopeWizard", () => {
  it("sends the breadcrumb and Cancel back where the person came from", () => {
    const initial = initialWizardState("c1", "Kopi Lane Holdings Pte. Ltd.");
    seen.state = initial;
    const html = renderToStaticMarkup(
      <NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} backHref="/companies/c1?tab=signing" />,
    );
    expect(html).toContain('href="/companies/c1?tab=signing"');
    expect(html).toContain(">Company</a>");
    expect(seen.cancel).toBe("/companies/c1?tab=signing");
    expect(seen.input?.backHref).toBe("/companies/c1?tab=signing");
  });

  it("counts a title save in the header note", () => {
    const initial = initialWizardState(null, null);
    seen.state = initial;
    seen.savingTitle = true;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.noteBusy).toBe("title");
    seen.savingTitle = false;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.noteBusy).toBeNull();
  });

  it("says Back when the back address is no known page", () => {
    const initial = initialWizardState(null, null);
    seen.state = initial;
    const html = renderToStaticMarkup(
      <NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} backHref="/no/such/page" />,
    );
    expect(html).toContain('href="/no/such/page">Back</a>');
  });

  it("goes back to the e-signing list when no back address is given", () => {
    const initial = initialWizardState(null, null);
    seen.state = initial;
    const html = renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(html).toContain('href="/documents/esigning"');
    expect(html).toContain(">E-signing</a>");
  });

  it("adds every file dropped on the e-signing list", () => {
    const files = [new File(["%PDF"], "a.pdf"), new File(["%PDF"], "b.pdf")];
    exchangePendingUpload(files);
    const initial = initialWizardState(null, null);
    seen.state = initial;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.uploadFiles).toHaveBeenCalledWith(files);
  });

  it("closes the other steps while files are being added", () => {
    const document = { envelopeDocumentId: "d1", name: "Loan", pageCount: 1, sourceLabel: "Upload", sourceId: null, visibility: "EVERYONE" };
    const signer = { id: "r1", name: "Mei", role: "", email: "", address: "", contactId: null, officerId: null, group: "A", documentIds: ["d1"] };
    const initial = initialWizardState(null, null);
    seen.state = { ...initial, documents: [document], signers: [signer] };
    const open = () => {
      renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
      return seen.steps.filter((step) => !step.disabled).map((step) => step.n);
    };
    expect(open()).toEqual([1, 2, 3]);
    seen.busy = "upload";
    expect(open()).toEqual([1]);
    // Steps closed only by the upload say so; steps that were already closed keep the usual reason.
    expect(seen.steps.map((step) => step.disabledReason)).toEqual([undefined, "Wait until this has finished", "Wait until this has finished", undefined, undefined]);
    seen.busy = null;
  });
});
