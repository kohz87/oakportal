import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { FieldGeneralFields } from "./FieldGeneralFields";

vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));

const base: EditableField = {
  id: "f1",
  key: "dormant_details",
  label: "Dormant details",
  type: "SHORT_TEXT",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
};

describe("FieldGeneralFields: imported and orphaned rules", () => {
  it("shows an imported rule in plain words with replace and remove, and no condition box", () => {
    const field = { ...base, hasImportedRule: true, ruleSummary: "Shown when 'Type of company' is 'Private'" };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={[{ key: "a", label: "A" }]} />);
    expect(html).toContain("Shown when &#x27;Type of company&#x27; is &#x27;Private&#x27;");
    expect(html).toContain("Replace with a simple condition");
    expect(html).toContain("Remove rule");
    expect(html).not.toContain('name="conditionFieldKey"');
    expect(html).not.toContain("cannot check");
  });

  it("says when an imported rule cannot be checked", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, hasImportedRule: true, conditionUnsupported: true }} earlierFields={[]} />);
    expect(html).toContain("cannot check");
  });

  it("shows no rule warning for an ordinary question", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={base} earlierFields={[]} />);
    expect(html).not.toContain("cannot check");
    expect(html).not.toContain("Remove rule");
  });

  it("keeps a condition on a question that is no longer above this one, so saving does not erase it", () => {
    const field = { ...base, condition: { fieldKey: "gone", equals: "Yes" } };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={[{ key: "a", label: "A" }]} />);
    expect(html).toContain("A question that is no longer above this one");
    expect(html).toMatch(/<option value="gone" selected="">/);
  });

  it("labels a repeat-group end marker by its name, not as a page break", () => {
    const html = renderToStaticMarkup(<FieldGeneralFields field={{ ...base, type: "PAGE_BREAK", inputType: "repeat_end" } as EditableField} earlierFields={[]} />);
    expect(html).toContain("Repeat group end");
  });

  it("offers the choices of the question a rule reads, by wording, and stores the value", () => {
    const earlier = [{ key: "declare", label: "Declaration", choices: [{ value: "No", label: "I do not confirm" }] }];
    const field = { ...base, condition: { fieldKey: "declare", equals: "No" } };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={earlier} />);
    expect(html).toMatch(/<select[^>]*name="conditionEquals"/);
    expect(html).toMatch(/<option value="No" selected="">I do not confirm<\/option>/);
    expect(html).not.toMatch(/<input[^>]*name="conditionEquals"/);
  });

  it("keeps a text box for the answer when the question the rule reads has no choices", () => {
    const field = { ...base, condition: { fieldKey: "a", equals: "x" } };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={[{ key: "a", label: "A" }]} />);
    expect(html).toMatch(/<input[^>]*name="conditionEquals"/);
  });

  it("says each choice problem in plain words", () => {
    const field = { ...base, type: "DROPDOWN" as const, optionProblems: ["Two choices save the same answer, so a client's pick can show as the other one."] };
    expect(renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={[]} />)).toContain("Two choices save the same answer");
  });

  it("marks a saved rule answer that is no longer one of the choices, and warns", () => {
    const earlier = [{ key: "declare", label: "Declaration", choices: [{ value: "No", label: "I do not confirm" }] }];
    const field = { ...base, condition: { fieldKey: "declare", equals: "I do not confirm" } };
    const html = renderToStaticMarkup(<FieldGeneralFields field={field} earlierFields={earlier} />);
    expect(html).toContain("I do not confirm (not one of the choices now)");
    expect(html).toContain("Pick the answer again and save");
    expect(html).toMatch(/<option value="I do not confirm" selected="">/);
  });
});
