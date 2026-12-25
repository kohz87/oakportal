import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RepeatSectionForm } from "./RepeatSectionForm";

vi.mock("../actions/save-repeat-section-action", () => ({ saveRepeatSectionAction: vi.fn() }));

const settings = {
  minItems: 2,
  maxItems: null,
  addLabel: "Add a director",
  itemLabel: "Director",
  total: { fieldKey: "shares", label: "Total shares", suffix: "%", target: 100 },
};

describe("RepeatSectionForm", () => {
  it("fills the boxes from the settings", () => {
    const html = renderToStaticMarkup(
      <RepeatSectionForm formId="f" fieldId="dirs" version="v1" title="Directors" settings={settings} members={[{ key: "shares", label: "Shares" }]} />,
    );
    expect(html).toContain('value="Add a director"');
    expect(html).toContain('value="Director"');
    expect(html).toContain("Shown as Director 1, Director 2");
    expect(html).toContain("Total shares");
  });

  it("lists the questions in the total picker", () => {
    const html = renderToStaticMarkup(
      <RepeatSectionForm formId="f" fieldId="dirs" version="v1" title="Directors" settings={settings} members={[{ key: "shares", label: "Shares" }]} />,
    );
    expect(html).toContain("No total");
    expect(html).toContain(">Shares<");
  });

  it("leaves the most-entries box blank for no limit", () => {
    const html = renderToStaticMarkup(
      <RepeatSectionForm formId="f" fieldId="dirs" version="v1" title="Directors" settings={settings} members={[]} />,
    );
    expect(html).toContain('placeholder="No limit"');
    expect(html).not.toContain('name="maxItems" type="number" inputMode="numeric" min="1" max="50" value="');
  });
});
