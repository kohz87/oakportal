import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesDateBound } from "./RulesDateBound";

describe("RulesDateBound", () => {
  it("shows the three relative boxes when the bound is counted from another date", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start", minDateOffsetDays: 2 });
    const out = renderToStaticMarkup(<RulesDateBound side="min" rules={rules} dateFields={[{ key: "start", label: "Start" }]} />);
    expect(out).toContain('name="rule:minDateFieldKey"');
    expect(out).toContain('name="rule:minDateOffsetDays"');
    expect(out).toContain('name="rule:minDateOffsetMonths"');
    expect(out).toContain('value="2"');
  });

  it("shows no date box for a bound with no limit", () => {
    const out = renderToStaticMarkup(<RulesDateBound side="max" rules={readFieldValidation({})} dateFields={[]} />);
    expect(out).toContain('name="date-mode:max"');
    expect(out).not.toContain('name="rule:maxDate"');
  });
});
