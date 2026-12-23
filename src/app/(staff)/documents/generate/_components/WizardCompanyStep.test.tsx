import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardCompany } from "../_lib/wizard-types";
import { WizardCompanyStep } from "./WizardCompanyStep";

// Static markup only. Paging, the Selected view and the search reset are clicks in the browser, so they are not covered here.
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

describe("WizardCompanyStep", () => {
  it("gives each picked company, and no other, a link to what its record fills in, which is below the list on a phone", () => {
    const links = [...renderStep({ selectedIds: ["co2"] }).matchAll(/<a[^>]*href="#company-summary"[^>]*>/g)].map(([tag]) => tag);
    expect(links).toEqual([expect.stringContaining('aria-label="See what the record of ZZ UX TEST Company 2 fills in"')]);
  });
  it("shows one page of 20 of the 45 companies", () => {
    const html = renderStep();
    expect(html.match(/type="checkbox"/g)?.length).toBe(20);
  });

  it("counts a selected company on a later page and gives it a chip", () => {
    const html = renderStep({ selectedIds: ["co41"] });
    expect(html).toContain("1 selected");
    expect(html).toContain('aria-label="Remove ZZ UX TEST Company 41"');
  });

  it("says the limit and disables unticked boxes at the cap", () => {
    const html = renderStep({ templateCount: 4, selectedIds: Array.from({ length: 25 }, (_, index) => COMPANIES[index + 20]!.id) });
    expect(html).toContain("up to 25");
    expect(html.match(/type="checkbox" disabled=""/g)?.length).toBe(20);
  });
});
