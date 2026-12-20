import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesPhoneFields } from "./RulesPhoneFields";

describe("RulesPhoneFields", () => {
  it("posts the country code switch with its marker and the default code selected", () => {
    const out = renderToStaticMarkup(<RulesPhoneFields rules={readFieldValidation({ splitPhoneCountryCode: true })} />);
    expect(out).toContain('name="rule:splitPhoneCountryCode"');
    expect(out).toContain('name="rule-set:splitPhoneCountryCode"');
    expect(out).toContain('value="+65" selected=""');
  });
});
