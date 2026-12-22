import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FieldChoiceSettings, type FieldChoiceSettingsField } from "./FieldChoiceSettings";

const base: FieldChoiceSettingsField = {
  type: "MULTIPLE_CHOICE",
  choiceLayout: "list",
  choiceInlineRight: false,
  choiceMinSelected: null,
  choiceAllowCustom: false,
};

function html(field: FieldChoiceSettingsField): string {
  return renderToStaticMarkup(<FieldChoiceSettings field={field} />);
}

describe("FieldChoiceSettings", () => {
  it("groups its settings in the panel's own fieldset style, not the browser's bordered box", () => {
    expect(html(base)).toContain('<fieldset class="frm-layout field-choice-settings">');
  });

  it("shows only the settings for the type", () => {
    const multiple = html(base);
    expect(multiple).toContain('name="choiceMinSelected"');
    expect(multiple).not.toContain('name="choiceAllowCustom"');
    const dropdown = html({ ...base, type: "DROPDOWN" });
    expect(dropdown).toContain('name="choiceAllowCustom"');
    expect(dropdown).not.toContain('name="choiceMinSelected"');
    expect(html({ ...base, type: "SHORT_TEXT" })).toBe("");
  });

  it("defaults come from the stored settings", () => {
    const markup = html({ ...base, choiceLayout: "buttons", choiceInlineRight: true, choiceMinSelected: 2 });
    expect(markup).toContain('value="buttons"');
    expect(markup).toContain('value="2"');
    expect(markup).toContain("checked");
  });

  it("offers Side by side, and opens on it when that is stored", () => {
    const markup = html({ ...base, choiceLayout: "row" });
    expect(markup).toContain("Side by side");
    expect(markup).toContain('name="choiceLayout" value="row"');
  });

  it("says which choices still take a line of their own, for Side by side only", () => {
    const note = "A choice with detail text, its own choices or a box to fill in takes a line of its own.";
    expect(html({ ...base, choiceLayout: "row" })).toContain(note);
    for (const choiceLayout of ["list", "buttons"] as const) expect(html({ ...base, choiceLayout })).not.toContain(note);
    expect(html({ ...base, type: "DROPDOWN", choiceLayout: "row" })).not.toContain(note);
  });

  it("minimum rejects a negative number", () => {
    expect(html(base)).toContain('min="0"');
  });
});
