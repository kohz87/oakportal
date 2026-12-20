import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesTextFields } from "./RulesTextFields";

describe("RulesTextFields", () => {
  it("names each box with its Oakcloud key and shows the stored values", () => {
    const out = renderToStaticMarkup(<RulesTextFields rules={readFieldValidation({ minLength: 5, startsWith: "AB" })} />);
    for (const key of ["minLength", "maxLength", "startsWith", "containsText", "notContainsText", "endsWith"]) {
      expect(out).toContain('name="rule:' + key + '"');
    }
    expect(out).toContain('value="5"');
    expect(out).toContain('value="AB"');
  });
});
