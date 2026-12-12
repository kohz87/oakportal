import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { NewEnvelopeWizard } from "./NewEnvelopeWizard";

const seen = vi.hoisted(() => ({
  state: null as unknown,
  input: null as { backHref?: string } | null,
  cancel: undefined as string | null | undefined,
  savingTitle: false,
  noteBusy: undefined as string | null | undefined,
}));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./use-wizard-controls", () => ({
  useWizardControls: (input: { backHref?: string }) => {
    seen.input = input;
    return { state: seen.state, busy: null, savingTitle: seen.savingTitle, error: null };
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
});
