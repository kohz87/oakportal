import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { EditableField } from "../_lib/editable-field";
import { RepeatMarkerDrawerBody } from "./RepeatMarkerDrawerBody";

vi.mock("../actions/save-repeat-section-action", () => ({ saveRepeatSectionAction: vi.fn() }));
vi.mock("../actions/save-form-field-action", () => ({ saveFormFieldAction: vi.fn() }));
vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

const start = { id: "dirs", key: "dirs", type: "PAGE_BREAK", label: "Directors", isRequired: false, choices: [], condition: null, conditionUnsupported: true, ruleUneditable: false, repeat: { settings: { minItems: 1, maxItems: null, addLabel: "Add row", itemLabel: null, total: null }, members: [] } } as unknown as EditableField;

describe("RepeatMarkerDrawerBody", () => {
  it("shows the section settings and the section's rule, in words about the section", () => {
    const html = renderToStaticMarkup(<RepeatMarkerDrawerBody formId="f" field={start} earlierFields={[{ key: "kind", label: "Kind" }]} />);
    expect(html).toContain("Save section");
    expect(html).toContain("Add a condition to show this section only sometimes.");
    expect(html).not.toContain("this question");
  });

  it("shows only a note on the end marker", () => {
    const html = renderToStaticMarkup(<RepeatMarkerDrawerBody formId="f" field={{ ...start, repeat: undefined } as EditableField} earlierFields={[]} />);
    expect(html).toContain("This is where the repeating section ends");
  });
});

describe("RepeatMarkerDrawerBody with a rule the editor cannot hold", () => {
  it("speaks of the section, not a question, when the rule can only be removed", () => {
    const imported = { ...start, ruleUneditable: true, conditionUnsupported: true, conditionRaw: { logic: "or", rules: [] }, ruleSummary: "Shown when Kind is Corporate" } as unknown as EditableField;
    const html = renderToStaticMarkup(<RepeatMarkerDrawerBody formId="f" field={imported} earlierFields={[{ key: "kind", label: "Kind" }]} />);
    expect(html).toContain("and the section will then always show");
    expect(html).not.toContain("the question will");
  });
});
