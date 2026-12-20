import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { FieldConditionsEditor } from "./FieldConditionsEditor";

vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

const base = {
  id: "f1",
  key: "zz_target",
  label: "ZZ target question",
  type: "SHORT_TEXT",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
  conditionRaw: null,
  ruleUneditable: false,
} as unknown as EditableField;

const earlier: RuleSourceField[] = [
  { key: "zz_declare", label: "ZZ declaration", choices: [{ value: "No", label: "I do not confirm" }] },
  { key: "zz_a", label: "ZZ question A" },
];

const andGroup = { logic: "and", rules: [{ fieldKey: "zz_a", operator: "not_equals", value: "Yes" }, { fieldKey: "zz_declare", operator: "equals", value: "No" }] };

describe("FieldConditionsEditor", () => {
  it("shows the empty state and sends no conditionJson when there is no rule", () => {
    const html = renderToStaticMarkup(<FieldConditionsEditor field={base} earlierFields={earlier} formId="zz-form" />);
    expect(html).toContain("Always shown. Add a condition to show this question only sometimes.");
    expect(html).not.toContain('name="conditionJson"');
  });

  it("renders the two rows of a stored all-conditions group", () => {
    const html = renderToStaticMarkup(
      <FieldConditionsEditor field={{ ...base, conditionRaw: andGroup } as EditableField} earlierFields={earlier} formId="zz-form" />,
    );
    expect(html.match(/aria-label="Question for condition \d+ in group 1"/g)).toHaveLength(2);
    expect(html).not.toContain('name="conditionJson"');
  });

  it("says that any group matches when there are several groups", () => {
    const twoGroups = { logic: "or", rules: [andGroup, { logic: "and", rules: [{ fieldKey: "zz_a", operator: "equals", value: "Yes" }] }] };
    const html = renderToStaticMarkup(
      <FieldConditionsEditor field={{ ...base, conditionRaw: twoGroups } as EditableField} earlierFields={earlier} formId="zz-form" />,
    );
    expect(html).toContain("Shown when any group matches.");
  });

  it("shows the notice and no editor controls for a rule the editor cannot hold", () => {
    const html = renderToStaticMarkup(
      <FieldConditionsEditor
        field={{ ...base, conditionRaw: { logic: "and", rules: [{ logic: "or", rules: [] }] }, ruleUneditable: true } as EditableField}
        earlierFields={earlier}
        formId="zz-form"
      />,
    );
    expect(html).toContain("The editor cannot change this rule.");
    expect(html).toContain("Remove rule");
    expect(html).not.toContain("Add condition");
    expect(html).not.toContain("<select");
  });

  it("renders the choices of a question with choices as a select", () => {
    const html = renderToStaticMarkup(
      <FieldConditionsEditor
        field={{ ...base, conditionRaw: { fieldKey: "zz_declare", equals: "No" } } as EditableField}
        earlierFields={earlier}
        formId="zz-form"
      />,
    );
    expect(html).toMatch(/<select[^>]*aria-label="Answer for condition 1 in group 1"/);
    expect(html).toMatch(/<option value="No"[^>]*>I do not confirm<\/option>/);
  });

  it("shows no answer box for a check that needs no answer", () => {
    const html = renderToStaticMarkup(
      <FieldConditionsEditor
        field={{ ...base, conditionRaw: { fieldKey: "zz_a", operator: "is_empty" } } as EditableField}
        earlierFields={earlier}
        formId="zz-form"
      />,
    );
    expect(html).toContain('aria-label="Check for condition 1 in group 1"');
    expect(html).not.toContain("Answer for condition 1 in group 1");
  });

  it("disables Add with a reason when there is no question above this one", () => {
    const html = renderToStaticMarkup(<FieldConditionsEditor field={base} earlierFields={[]} formId="zz-form" />);
    expect(html).toContain("Add a question above this one first");
    expect(html).toContain('aria-disabled="true"');
  });

  it("has no keep or replace wording", () => {
    const html = renderToStaticMarkup(
      <FieldConditionsEditor field={{ ...base, conditionRaw: andGroup } as EditableField} earlierFields={earlier} formId="zz-form" />,
    );
    expect(html).not.toMatch(/keep|replace/i);
  });
});
