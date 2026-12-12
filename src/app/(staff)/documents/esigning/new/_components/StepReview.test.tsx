import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { StepReview } from "./StepReview";
import type { WizardControls } from "./wizard-controls";

vi.mock("./ReviewPreviews", () => ({ ReviewPreviews: () => null }));
vi.mock("./ReviewSignersCard", () => ({ ReviewSignersCard: () => null }));
vi.mock("./ReviewSummaryCard", () => ({ ReviewSummaryCard: () => null }));
vi.mock("./WizardNav", () => ({ WizardNav: () => null }));

describe("StepReview", () => {
  it("shows the send warnings and leaves Send enabled", () => {
    const ctl = {
      state: initialWizardState(null, null),
      pickers: {},
      busy: null,
      problems: [],
      warnings: ['Name "김민준": these characters cannot be printed'],
      checked: true,
    } as unknown as WizardControls;
    const html = renderToStaticMarkup(<StepReview ctl={ctl} />);
    expect(html).toContain("Check before sending");
    expect(html).toContain("김민준");
    expect(html).not.toContain("disabled");
  });
});
