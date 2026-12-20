import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormCell } from "./PublicFormCell";

function field(extra: Partial<PublicFormField & { layoutWidth: number }> = {}): PublicFormField {
  return {
    id: "f", key: "email", type: "SHORT_TEXT", label: "Email", helpText: null, placeholder: null, isRequired: false, hideLabel: false,
    isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra,
  };
}

describe("PublicFormCell", () => {
  it("a rule question is a fieldset with the width class and its rule key", () => {
    const out = renderToStaticMarkup(<PublicFormCell field={field({ layoutWidth: 50 } as never)} rule>x</PublicFormCell>);
    expect(out).toContain("<fieldset");
    expect(out).toContain('class="pub-rule pub-cell pub-w-50"');
    expect(out).toContain('data-rule-key="email"');
  });

  it("a question without a rule is a div with the width class", () => {
    const out = renderToStaticMarkup(<PublicFormCell field={field({ layoutWidth: 33 } as never)} rule={false}>x</PublicFormCell>);
    expect(out).toContain('<div class="pub-cell pub-w-33"');
    expect(out).not.toContain("fieldset");
  });

  it("a new row adds pub-new", () => {
    const out = renderToStaticMarkup(<PublicFormCell field={field({ layoutWidth: 50, validation: { layoutBreakBefore: true } as never })} rule={false}>x</PublicFormCell>);
    expect(out).toContain("pub-new");
  });

  it("a question with no width is full width", () => {
    const out = renderToStaticMarkup(<PublicFormCell field={field()} rule={false}>x</PublicFormCell>);
    expect(out).toBe('<div class="pub-cell">x</div>');
  });
});
