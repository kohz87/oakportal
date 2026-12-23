import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readRulesPatch } from "../_lib/read-rules-patch";
import { RulesDefaultField } from "./RulesDefaultField";

describe("RulesDefaultField", () => {
  it("uses the default box name for a text answer", () => {
    const out = renderToStaticMarkup(<RulesDefaultField rules={readFieldValidation({ defaultValue: "Singapore" })} inputType={null} />);
    expect(out).toContain('name="rule:defaultValue"');
    expect(out).toContain('value="Singapore"');
  });

  it("gives a date its own date box under the same name", () => {
    const out = renderToStaticMarkup(<RulesDefaultField rules={readFieldValidation({ defaultValue: "2027-03-01" })} inputType="date" />);
    expect(out).toContain('name="rule:defaultValue"');
    expect(out).toContain("2027-03-01");
  });

  it("posts a stored word today unchanged, so saving another rule does not fix the day", () => {
    const stored = { defaultValue: "today" };
    const out = renderToStaticMarkup(<RulesDefaultField rules={readFieldValidation(stored)} inputType="date" />);
    const form = new FormData();
    form.set("originalRules", JSON.stringify(stored));
    form.set("rule:defaultValue", /name="rule:defaultValue" value="([^"]*)"/.exec(out)![1]!);
    expect(readRulesPatch(form)).toEqual({});
  });
});
