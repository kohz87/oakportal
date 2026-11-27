import { describe, expect, it } from "vitest";
import type { EditableField } from "../_components/FieldGeneralForm";
import { groupFieldsBySection } from "./group-fields-by-section";

const field = (id: string, type: EditableField["type"], label: string): EditableField => ({
  id,
  key: id,
  label,
  type,
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
});

describe("groupFieldsBySection", () => {
  it("starts a section at each page break", () => {
    const sections = groupFieldsBySection([
      field("a", "SHORT_TEXT", "Name"),
      field("b", "PAGE_BREAK", "Identity documents"),
      field("c", "FILE_UPLOAD", "Passport"),
    ]);
    expect(sections.map((s) => s.title)).toEqual([null, "Identity documents"]);
    expect(sections[1]?.fields.map((f) => f.id)).toEqual(["b", "c"]);
  });
  it("returns nothing for no questions", () => {
    expect(groupFieldsBySection([])).toEqual([]);
  });
});
