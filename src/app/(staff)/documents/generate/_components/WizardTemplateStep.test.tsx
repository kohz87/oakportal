import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardTemplate } from "../_lib/wizard-types";
import { WizardTemplateStep } from "./WizardTemplateStep";

// Static markup only: the page buttons, the Selected view and the reset on a new search are clicks in the browser (the cut itself is
// tested in page-templates.test.ts).
const TEMPLATES: WizardTemplate[] = Array.from({ length: 45 }, (_, index) => ({
  id: "t" + (index + 1),
  name: "ZZ UX TEST Template " + (index + 1),
  category: "CORPORATE",
  placeholderKeys: [],
  fieldSpecs: [],
  wordTemplate: false,
  wordFileMissing: false,
}));

const render = (selectedIds: string[] = []) =>
  renderToStaticMarkup(
    <WizardTemplateStep templates={TEMPLATES} presets={[]} selectedIds={selectedIds} category="All" query="" onToggle={vi.fn()} onPreset={vi.fn()} onCategory={vi.fn()} onQuery={vi.fn()} />,
  );

describe("WizardTemplateStep", () => {
  it("shows 20 of the 45 templates with a pager", () => {
    const html = render();
    expect(html.match(/>Add</g)?.length).toBe(20);
    expect(html).toContain("1-20 of 45 templates");
  });
  it("keeps a template chosen on another page in view as a chip, and counts it", () => {
    const html = render(["t41"]);
    expect(html).toContain('aria-label="Remove ZZ UX TEST Template 41"');
    expect(html).toContain("Selected (1)");
  });
});
