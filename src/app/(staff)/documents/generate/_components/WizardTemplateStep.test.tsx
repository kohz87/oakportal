import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardTemplate } from "../_lib/wizard-types";
import { WizardTemplateStep } from "./WizardTemplateStep";

// Static markup only: the page buttons and the reset on a new search are clicks in the browser (the cut itself is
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

const render = (selectedIds: string[] = [], templates = TEMPLATES) =>
  renderToStaticMarkup(
    <WizardTemplateStep templates={templates} presets={[]} selectedIds={selectedIds} category="All" query="" onToggle={vi.fn()} onPreset={vi.fn()} onCategory={vi.fn()} onQuery={vi.fn()} />,
  );

describe("WizardTemplateStep", () => {
  it("shows 20 of the 45 templates with a pager", () => {
    const html = render();
    expect(html.match(/>Add</g)?.length).toBe(20);
    expect(html).toContain("1-20 of 45 templates");
  });
  it("lists the chosen ones beside, in their order and whatever page they are on, with how many and a button to take each out", () => {
    const html = render(["t41", "t3"]);
    expect([...html.matchAll(/aria-label="Remove ([^"]*)"/g)].map(([, name]) => name)).toEqual(["ZZ UX TEST Template 41", "ZZ UX TEST Template 3"]);
    expect(html).toMatch(/<h2[^>]*>Selected<.*?>2 documents</);
    expect(render()).toContain("Nothing yet. Add a document from the list.");
  });
  it("is one line each: the name and its kind, and nothing of a Word file that is ready", () => {
    const html = render([], [{ ...TEMPLATES[0]!, wordTemplate: true }]);
    expect(html).toMatch(/ZZ UX TEST Template 1<.*?class="pick-kind">Corporate</);
    expect(html).not.toMatch(/Oakcloud|Ready|Word/);
    expect(html).not.toContain("pick-note");
  });
  it("says what a preset is without, and cannot be pressed once nothing of it is left", () => {
    const draw = (templateIds: string[]) =>
      renderToStaticMarkup(
        <WizardTemplateStep templates={TEMPLATES} presets={[{ id: "p1", name: "ZZ set", templateIds, gone: [{ id: "x1", name: "ZZ Letter", why: "bin" }] }]} selectedIds={[]} category="All" query="" onToggle={vi.fn()} onPreset={vi.fn()} onCategory={vi.fn()} onQuery={vi.fn()} />,
      );
    expect(draw(["t1", "x1"])).toContain("Preset ZZ set: ZZ Letter is in the recycle bin. It adds the rest.");
    expect(draw(["t1", "x1"])).not.toMatch(/disabled=""[^>]*>Preset: ZZ set/);
    expect(draw(["x1"])).toMatch(/disabled=""[^>]*>Preset: ZZ set/);
    expect(draw(["x1"])).not.toContain("It adds the rest");
  });
  it("says what needs attention, and does not add it", () => {
    const html = render([], [{ ...TEMPLATES[0]!, wordTemplate: true, wordFileMissing: true }]);
    expect(html).toContain("pick-note");
    expect(html).toContain("been imported yet");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });
  it("asks for a moment when the disk did not give a Word file, and does not call it one that was never imported", () => {
    const html = render([], [{ ...TEMPLATES[0]!, wordTemplate: true, wordFileMissing: true, wordFileState: "unread" }]);
    expect(html).toContain("Try again in a moment");
    expect(html).not.toContain("been imported yet");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });
});
