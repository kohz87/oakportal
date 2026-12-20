import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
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
});
