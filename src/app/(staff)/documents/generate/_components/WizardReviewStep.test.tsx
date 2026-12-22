import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/request-missing-action", () => ({ requestMissingAction: vi.fn() }));

const { WizardReviewStep } = await import("./WizardReviewStep");

const rows = [{ title: "T", companyId: "c", companyName: "Co", templateName: "Tpl", status: "GENERATING" as const, message: "", missing: [] }];
const base = { rows, missing: [], personProblems: [], finished: false, error: null };

describe("WizardReviewStep while generating", () => {
  it("says nothing extra before the time limit", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} running slow={false} />);
    expect(html).not.toContain("taking longer than usual");
  });
  it("past the time limit, says so and links to Generated documents", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} running slow />);
    expect(html).toContain("This is taking longer than usual");
    expect(html).toContain("It may still finish");
    expect(html).toContain('href="/documents/generated"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Keep this tab open until it finishes.");
  });
  it("names the step button by where it is, since the page has a Back of its own", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} running slow />);
    expect(html).toContain("use Back at the bottom of the page to return to Configure");
  });
  it("shows a server error as a message", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} running={false} slow={false} error="Oakportal could not be reached." />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Oakportal could not be reached.");
  });
  it("names the empty values by the labels it is given", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} missing={["AGM date"]} running={false} slow={false} />);
    expect(html).toContain("Still empty: AGM date.");
    expect(html).toContain("Go back to Configure");
  });
  it("does not send anyone back to Configure once the documents are made", () => {
    const html = renderToStaticMarkup(<WizardReviewStep {...base} missing={["AGM date"]} running={false} slow={false} finished />);
    expect(html).toContain("open one to fill them in");
    expect(html).not.toContain("Go back to Configure");
  });
});
