import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesNumberFields } from "./RulesNumberFields";

describe("RulesNumberFields", () => {
  it("names the bounds with Oakcloud keys and shows the stored values", () => {
    const out = renderToStaticMarkup(<RulesNumberFields rules={readFieldValidation({ min: 1, max: 10 })} />);
    expect(out).toContain('name="rule:min"');
    expect(out).toContain('name="rule:max"');
    expect(out).toContain('name="rule:equal"');
    expect(out).toContain('value="10"');
  });
});
