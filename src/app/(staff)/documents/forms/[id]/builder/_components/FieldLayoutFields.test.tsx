import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { FieldLayoutFields } from "./FieldLayoutFields";

function field(extra: Partial<EditableField & { layoutWidth: number; breakBefore: boolean }> = {}): EditableField {
  return {
    id: "f", key: "email", label: "Email", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null,
    layoutWidth: 50, breakBefore: false, isPageBreak: false, ...extra,
  } as EditableField;
}

describe("FieldLayoutFields", () => {
  it("offers the six widths as radio buttons named layoutWidth", () => {
    const out = renderToStaticMarkup(<FieldLayoutFields field={field()} />);
    expect((out.match(/type="radio"/g) ?? []).length).toBe(6);
    expect(out).toContain('name="layoutWidth"');
    for (const width of [25, 33, 50, 66, 75, 100]) expect(out).toContain('value="' + width + '"');
  });

  it("checks the saved width", () => {
    const out = renderToStaticMarkup(<FieldLayoutFields field={field({ layoutWidth: 75 })} />);
    const tags = out.match(/<input[^>]*>/g) ?? [];
    const tagFor = (width: number) => tags.find((tag) => tag.includes('value="' + width + '"')) ?? "";
    expect(tagFor(75)).toContain("checked");
    expect(tagFor(50)).not.toContain("checked");
  });

  it("checks the new-row toggle from the field", () => {
    const out = renderToStaticMarkup(<FieldLayoutFields field={field({ breakBefore: true })} />);
    expect(out).toContain("Start on a new row");
    expect(out).toContain('name="layoutBreakBefore"');
  });

  it("shows the width legend and the note", () => {
    const out = renderToStaticMarkup(<FieldLayoutFields field={field()} />);
    expect(out).toContain("<legend>Width</legend>");
    expect(out).toContain("side by side on screens 768px wide");
  });

  it("shows nothing for a repeat marker", () => {
    expect(renderToStaticMarkup(<FieldLayoutFields field={field({ inputType: "repeat_start" } as never)} />)).toBe("");
  });

  it("a page break shows the page note and no width radios", () => {
    const out = renderToStaticMarkup(<FieldLayoutFields field={field({ isPageBreak: true, type: "PAGE_BREAK" } as never)} />);
    expect(out).toContain("<legend>Page</legend>");
    expect(out).toContain("A blank label gives the page no heading.");
    expect(out).not.toContain('type="radio"');
  });
});
