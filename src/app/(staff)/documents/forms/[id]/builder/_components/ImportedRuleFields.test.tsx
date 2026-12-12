import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import { ImportedRuleFields } from "./ImportedRuleFields";

vi.mock("../actions/remove-field-rule-action", () => ({ removeFieldRuleAction: vi.fn() }));
// A static render cannot click "Replace with a simple condition", so the two states that click sets are started as set.
vi.mock("react", async (importOriginal) => {
  const real = await importOriginal<typeof import("react")>();
  const useState = ((initial: unknown) => real.useState(initial === false ? true : initial === "" ? "declare" : initial)) as typeof real.useState;
  return { ...real, default: { ...real, useState }, useState };
});

const field: EditableField = {
  id: "f1", key: "reason", label: "Reason", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null,
  hasImportedRule: true, ruleSummary: "Shown when 'Declaration' is 'No'",
};

describe("ImportedRuleFields: replacing the rule", () => {
  it("offers the choices of the question the new condition reads", () => {
    const earlier = [{ key: "declare", label: "Declaration", choices: [{ value: "No", label: "I do not confirm" }] }];
    const html = renderToStaticMarkup(<ImportedRuleFields formId="form" field={field} earlierFields={earlier} />);
    expect(html).toMatch(/<select[^>]*name="conditionEquals"/);
    expect(html).toContain("I do not confirm");
  });
});
