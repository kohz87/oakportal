import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesTimeZoneFields } from "./RulesTimeZoneFields";

describe("RulesTimeZoneFields", () => {
  it("selects the stored zone from the list", () => {
    const out = renderToStaticMarkup(<RulesTimeZoneFields rules={readFieldValidation({ timezoneDefault: "Asia/Tokyo" })} />);
    expect(out).toContain('name="rule:timezoneDefault"');
    expect(out).toContain('value="Asia/Tokyo" selected=""');
  });
});
