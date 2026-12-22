import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { exchangePendingUpload } from "../../_lib/pending-upload";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { StepperStep } from "@/components/ui";
import { NewEnvelopeWizard } from "./NewEnvelopeWizard";

const seen = vi.hoisted(() => ({
  state: null as unknown,
  input: null as { backHref?: string } | null,
  discard: undefined as string | null | undefined,
  busy: null as string | null,
  steps: [] as readonly StepperStep[],
  uploadFiles: vi.fn(),
  savingTitle: false,
  noteStatus: undefined as string | undefined,
  error: null as string | null,
  unsaved: false,
  nav: null as null | { onBack: () => void; onPrimary: () => void },
  stepTo: vi.fn(),
  goTo: vi.fn(),
}));
const focus = vi.hoisted(() => ({ asked: "", wentNext: vi.fn() }));
vi.mock("@/components/ui/use-focus-heading-after-back", () => ({
  useFocusHeadingAfterBack: (_step: number, _busy: boolean, preferred: string) => {
    focus.asked = preferred;
    return { areaRef: { current: null }, wentBack: () => {}, wentNext: focus.wentNext };
  },
}));
vi.mock("./WizardNav", () => ({
  WizardNav: (props: { onBack: () => void; onPrimary: () => void; status?: ReactNode; discard?: ReactNode }) => {
    seen.nav = props;
    return (
      <>
        {props.status}
        {props.discard}
      </>
    );
  },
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
  UnsavedChangesGuard: () => null,
  ConfirmDialog: () => null,
  Stepper: ({ steps }: { steps: readonly StepperStep[] }) => {
    seen.steps = steps;
    return null;
  },
}));

vi.mock("@/components/ui/BackLink", () => ({ BackLink: ({ fallback }: { fallback: string }) => <a data-back="" href={fallback}>Back</a> }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./use-wizard-controls", () => ({
  useWizardControls: (input: { backHref?: string }) => {
    seen.input = input;
    return { state: seen.state, busy: seen.busy, savingTitle: seen.savingTitle, savedAt: null, unsaved: seen.unsaved, saveFailed: false, error: seen.error, uploadFiles: seen.uploadFiles, stepTo: seen.stepTo, goTo: seen.goTo };
  },
}));
vi.mock("./DiscardDraftButton", () => ({
  DiscardDraftButton: (props: { backHref?: string }) => {
    seen.discard = props.backHref;
    return null;
  },
}));
vi.mock("./DraftSavedNote", () => ({
  DraftSavedNote: (props: { status: string }) => {
    seen.noteStatus = props.status;
    return null;
  },
}));
vi.mock("./StepDocuments", () => ({ StepDocuments: () => null }));
vi.mock("./StepSigners", () => ({ StepSigners: () => null }));
vi.mock("./StepFields", () => ({ StepFields: () => null }));
vi.mock("./StepDelivery", () => ({ StepDelivery: () => null }));
vi.mock("./StepReview", () => ({ StepReview: () => null }));

describe("NewEnvelopeWizard", () => {
  it("has the shared Back button, with or without a saved draft", () => {
    seen.state = { ...initialWizardState("c1", "Kopi Lane Holdings Pte. Ltd."), envelopeId: "e1" };
    const html = renderToStaticMarkup(<NewEnvelopeWizard initial={seen.state as never} pickers={{} as never} prefill={null} backHref="/companies/c1" />);
    expect(html).toContain('<a data-back="" href="/companies/c1">Back</a>');
  });

  it("sends the breadcrumb and Cancel back where the person came from", () => {
    const initial = initialWizardState("c1", "Kopi Lane Holdings Pte. Ltd.");
    seen.state = initial;
    const html = renderToStaticMarkup(
      <NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} backHref="/companies/c1?tab=signing" />,
    );
    expect(html).toContain('href="/companies/c1?tab=signing"');
    expect(html).toContain(">Company</a>");
    // No draft yet: Cancel is a plain link back.
    expect(html).toMatch(/href="\/companies\/c1\?tab=signing"[^>]*>Cancel</);
    expect(seen.input?.backHref).toBe("/companies/c1?tab=signing");
  });

  it("offers Discard draft, with the way back, once a draft exists", () => {
    const initial = { ...initialWizardState(null, null), envelopeId: "e1" };
    seen.state = initial;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} backHref="/companies/c1?tab=signing" />);
    expect(seen.discard).toBe("/companies/c1?tab=signing");
  });

  it("counts a title save on the floating bar", () => {
    const initial = { ...initialWizardState(null, null), envelopeId: "e1" };
    seen.state = initial;
    seen.savingTitle = true;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.noteStatus).toBe("saving");
    seen.savingTitle = false;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.noteStatus).toBe("saved");
  });

  it("does not call a change Not saved for a message that is not about saving", () => {
    const initial = { ...initialWizardState(null, null), envelopeId: "e1" };
    seen.state = initial;
    seen.error = "The document named in the link could not be added.";
    seen.unsaved = true;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(seen.noteStatus).toBe("unsaved");
    seen.error = null;
    seen.unsaved = false;
  });

  it("names the page after the envelope, with no line under it", () => {
    const initial = { ...initialWizardState(null, null), envelopeId: "e1", title: "ZZ UX TEST pack" };
    seen.state = initial;
    const html = renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    expect(html).toContain('<h1 title="ZZ UX TEST pack">ZZ UX TEST pack</h1>');
    expect(html).not.toContain('class="sub"');
    expect(html).not.toContain("of 5");
  });

  it("saves on Back: it moves through stepTo, not goTo", () => {
    const initial = { ...initialWizardState(null, null), envelopeId: "e1", step: 3 as const };
    seen.state = initial;
    renderToStaticMarkup(<NewEnvelopeWizard initial={initial} pickers={{} as never} prefill={null} />);
    seen.nav?.onBack();
    expect(seen.stepTo).toHaveBeenCalledWith(2);
    expect(seen.goTo).not.toHaveBeenCalled();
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
    const signer = { id: "r1", name: "Mei", role: "", email: "", address: "", contactId: null, officerId: null, group: "A" };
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

describe("NewEnvelopeWizard Back", () => {
  it.each([2, 3, 4, 5])("leaves only the step's own Back on step %i", (step) => {
    seen.state = { ...initialWizardState(null, null), step, envelopeId: "e1", delivery: { method: "email" }, signers: [], documents: [], fields: [] };
    const html = renderToStaticMarkup(<NewEnvelopeWizard initial={seen.state as never} pickers={{} as never} prefill={null} />);
    expect(html).not.toContain("data-back");
  });

  // Regression: Next left keyboard focus on nothing, and Back to step 1 went to "In this envelope" instead of "Add documents".
  it("tells the focus hook of Next, and asks for the Add documents heading", () => {
    seen.state = initialWizardState("c1", "Kopi Lane Holdings Pte. Ltd.");
    seen.stepTo.mockClear();
    focus.wentNext.mockClear();
    renderToStaticMarkup(<NewEnvelopeWizard initial={seen.state as never} pickers={{} as never} prefill={null} />);
    expect(focus.asked).toBe("#wizard-documents h2");
    seen.nav!.onPrimary();
    expect(focus.wentNext).toHaveBeenCalledOnce();
    expect(seen.stepTo).toHaveBeenCalledWith(2);
  });
});
