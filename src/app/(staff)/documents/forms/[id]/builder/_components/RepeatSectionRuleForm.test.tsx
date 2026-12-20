import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { EditableField } from "../_lib/editable-field";
import { RepeatSectionRuleForm } from "./RepeatSectionRuleForm";

vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));
vi.mock("../actions/save-form-field-action", () => ({ saveFormFieldAction: vi.fn() }));

const field = { id: "dirs", key: "dirs", type: "PAGE_BREAK", label: "Directors", isRequired: false, choices: [], condition: { fieldKey: "kind", equals: "Corporate" }, conditionRaw: { fieldKey: "kind", equals: "Corporate" }, conditionUnsupported: false, ruleUneditable: false } as unknown as EditableField;

describe("RepeatSectionRuleForm", () => {
  it("offers the show or hide rule for the whole section and keeps its title and saved rule", () => {
    const html = renderToStaticMarkup(<RepeatSectionRuleForm formId="f" field={field} earlierFields={[{ key: "kind", label: "Kind", choices: [{ value: "Individual", label: "Individual" }, { value: "Corporate", label: "Corporate" }] }]} />);
    expect(html).toContain("Group 1");
    expect(html).toContain('name="label" value="Directors"');
    expect(html).toContain("Save rule");
    // A rule is only sent back once the person changed it, so the saved one is never rewritten.
    expect(html).not.toContain('name="conditionJson"');
  });

  it("keeps a saved rule that points at a question that is gone in the list, so it can be changed or removed", () => {
    const gone = { ...field, conditionUnsupported: true, condition: { fieldKey: "gone", equals: "x" }, conditionRaw: { fieldKey: "gone", equals: "x" } } as EditableField;
    const html = renderToStaticMarkup(<RepeatSectionRuleForm formId="f" field={gone} earlierFields={[{ key: "kind", label: "Kind", choices: [] }]} />);
    expect(html).toContain("A question that is no longer above this one");
  });
});
