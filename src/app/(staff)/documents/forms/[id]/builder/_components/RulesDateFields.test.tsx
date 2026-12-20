import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesDateFields } from "./RulesDateFields";

describe("RulesDateFields", () => {
  it("has both bounds and the two switches with their markers", () => {
    const out = renderToStaticMarkup(<RulesDateFields rules={readFieldValidation({})} dateFields={[]} />);
    expect(out).toContain('name="date-mode:min"');
    expect(out).toContain('name="date-mode:max"');
    expect(out).toContain('name="rule:defaultToday"');
    expect(out).toContain('name="rule:alwaysDefaultToday"');
    expect(out).toContain('name="rule-set:defaultToday"');
  });
});
