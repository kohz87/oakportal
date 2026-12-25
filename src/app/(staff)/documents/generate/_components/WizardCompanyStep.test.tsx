import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardCompany } from "../_lib/wizard-types";
import { WizardCompanyStep } from "./WizardCompanyStep";

// Static markup only. Paging and the search reset are clicks in the browser, so they are not covered here.
const COMPANIES: WizardCompany[] = Array.from({ length: 45 }, (_, index) => ({
  id: "co" + (index + 1),
  name: "ZZ UX TEST Company " + (index + 1),
  uen: "2019" + String(index + 1).padStart(5, "0") + "Z",
}));

function renderStep(overrides: Partial<{ selectedIds: string[]; templateCount: number }> = {}) {
  return renderToStaticMarkup(
    <WizardCompanyStep
      companies={COMPANIES}
      selectedIds={overrides.selectedIds ?? []}
      query=""
      templateCount={overrides.templateCount ?? 1}
      onToggle={vi.fn()}
      onQuery={vi.fn()}
    />,
  );
}

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/load-company-summaries-action", () => ({ loadCompanySummariesAction: vi.fn() }));

describe("WizardCompanyStep", () => {
  it("says in one line what a company is, and adds or takes out by a button with its name", () => {
    const html = renderStep({ selectedIds: ["co2"] });
    expect(html).toMatch(/ZZ UX TEST Company 1<.*?class="pick-kind">UEN 201900001Z</);
    expect([html.includes('aria-label="Add ZZ UX TEST Company 1"'), html.includes('aria-label="Added ZZ UX TEST Company 2"')]).toEqual([true, true]);
  });
  it("shows the record of the picked ones, and says quietly when there are none", () => {
    expect(renderStep({ selectedIds: ["co2"] })).toContain("Filled in for you when the documents are made");
    expect(renderStep()).toContain("Nothing yet. Add a company from the list.");
    expect(renderStep()).not.toContain("Filled in for you");
  });
  it("shows one page of 20 of the 45 companies", () => {
    const html = renderStep();
    expect(html.match(/>Add</g)?.length).toBe(20);
  });

  it("counts a selected company on a later page and lists it beside", () => {
    const html = renderStep({ selectedIds: ["co41"] });
    expect(html).toMatch(/<h2[^>]*>Selected<.*?>1 company</);
    expect(html).toContain('aria-label="Remove ZZ UX TEST Company 41"');
  });

  it("says the limit and turns the others off at the cap", () => {
    const html = renderStep({ templateCount: 4, selectedIds: Array.from({ length: 25 }, (_, index) => COMPANIES[index + 20]!.id) });
    expect(html).toContain("Up to 25 at a time");
    expect(html.match(/<button[^>]*disabled=""[^>]*aria-label="Add |<button[^>]*aria-label="Add [^>]*disabled=""/g)?.length).toBe(20);
  });
});
