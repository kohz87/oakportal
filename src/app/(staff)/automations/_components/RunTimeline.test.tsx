import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RunTimeline } from "./RunTimeline";
import type { StepRunRowProps } from "./StepRunRow";

vi.mock("../actions/retry-step-action", () => ({ retryStepAction: vi.fn() }));
vi.mock("../actions/dismiss-step-action", () => ({ dismissStepAction: vi.fn() }));
vi.mock("../actions/choose-template-action", () => ({ chooseTemplateAction: vi.fn() }));
vi.mock("../actions/choose-company-action", () => ({ chooseCompanyAction: vi.fn() }));
vi.mock("../../_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: vi.fn() }));

const BASE: StepRunRowProps["step"] = { id: "step", position: 0, actionLabel: "AI review", status: "PENDING", attempts: 0, lastError: null, resolutionNote: null, finishedAtText: null };
const render = (steps: StepRunRowProps["step"][], canApprove = true, canRetry?: boolean) =>
  renderToStaticMarkup(<RunTimeline steps={steps} canApprove={canApprove} canRetry={canRetry} />);

describe("RunTimeline", () => {
  it.each([
    ["PENDING", "Waiting to run"],
    ["PROCESSING", "Running now"],
    ["SUCCEEDED", "Done"],
    ["FAILED_RETRYABLE", "Will try again"],
    ["DISMISSED", "Dismissed"],
  ])("says %s in words and offers no buttons", (status, words) => {
    const html = render([{ ...BASE, status }]);
    expect(html).toContain("1. AI review");
    expect(html).toContain(words);
    expect(html).not.toContain(status);
    expect(html).not.toContain("Retry");
    expect(html).not.toContain("Dismiss with note");
  });

  it("shows the tries, the error and both buttons for a step that needs attention", () => {
    const html = render([{ ...BASE, status: "NEEDS_ATTENTION", attempts: 5, lastError: "The AI could not be reached." }]);
    expect(html).toContain("Needs attention");
    expect(html).toContain("Tried 5 times");
    expect(html).toContain("The AI could not be reached.");
    expect(html).toContain("Retry");
    expect(html).toContain("Dismiss with note");
  });

  it("offers Choose template only to a step whose own is gone, with permission", () => {
    const waiting = { ...BASE, status: "NEEDS_ATTENTION", needsInput: "template", templates: [{ id: "t1", name: "ZZ UX TEST Letter" }] };
    const offered = render([waiting]);
    expect(offered).toContain("Choose template");
    expect(offered).toContain('<option value="t1">ZZ UX TEST Letter</option>');
    expect(render([waiting], false)).not.toContain("Choose template");
    expect(render([{ ...waiting, needsInput: null }])).not.toContain("Choose template");
    expect(render([{ ...waiting, templates: null }])).toContain("You need permission to read templates");
    expect(render([waiting], true, false)).not.toContain("Choose template");
  });

  it("offers Choose company only to a step that waits for one, with permission", () => {
    const waiting = { ...BASE, status: "NEEDS_ATTENTION", needsInput: "company", companies: [{ value: "c1", label: "ZZ UX TEST Co" }] };
    // A search box, not a fixed list, so any company can be found.
    const offered = render([waiting]);
    expect(offered).toContain('role="combobox"');
    expect(offered).toContain('type="hidden" name="companyId"');
    expect(render([waiting], false)).not.toContain("Choose company");
    expect(render([{ ...waiting, needsInput: null }])).not.toContain("Choose company");
    expect(render([{ ...waiting, companies: null }])).not.toContain("Choose company");
    expect(render([{ ...waiting, companies: null }])).toContain("You need permission to read companies");
    expect(render([waiting], true, false)).not.toContain("Choose company");
  });

  it("offers no buttons without permission", () => {
    const html = render([{ ...BASE, status: "NEEDS_ATTENTION" }], false);
    expect(html).not.toContain("Retry");
    expect(html).not.toContain("Dismiss with note");
  });

  it("offers only Dismiss when the step cannot be run again", () => {
    const html = render([{ ...BASE, status: "NEEDS_ATTENTION" }], true, false);
    expect(html).not.toContain("Retry");
    expect(html).toContain("Dismiss with note");
  });

  it("shows the note a dismissed step was closed with", () => {
    expect(render([{ ...BASE, status: "DISMISSED", resolutionNote: "ZZ UX TEST done by hand" }])).toContain("ZZ UX TEST done by hand");
  });

  it("says a retried step waits while the automation is paused", () => {
    const paused = renderToStaticMarkup(<RunTimeline steps={[{ ...BASE, status: "NEEDS_ATTENTION" }]} canApprove paused />);
    expect(paused).toContain("It runs when the automation is turned on again.");
    expect(render([{ ...BASE, status: "NEEDS_ATTENTION" }])).not.toContain("turned on again");
  });

  it("says when a run has no steps", () => {
    expect(render([])).toContain("This run has no steps.");
  });
});
