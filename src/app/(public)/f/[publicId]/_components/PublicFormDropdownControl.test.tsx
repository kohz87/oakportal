import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormDropdownControl } from "./PublicFormDropdownControl";
import { PublicSearchableSelect } from "./PublicSearchableSelect";

const base = { id: "f1", key: "signer", type: "DROPDOWN", label: "Signer", isRequired: true, options: [], validation: null } as unknown as PublicFormField;
const draw = (field: PublicFormField) => renderToStaticMarkup(<PublicFormDropdownControl field={field} value="" id="x" aria={{}} />);

describe("PublicFormDropdownControl", () => {
  it("marks a required dropdown as required in the browser", () => {
    expect(draw(base)).toContain("required");
  });

  it("does not mark a required dropdown fed by a section as required while it has no choices (the server still asks)", () => {
    expect(draw({ ...base, validation: { optionsFromRepeatFieldKey: "name" } } as unknown as PublicFormField)).not.toContain("required");
  });

  it("hands the question's own hint to the search box of a long list", () => {
    const options = Array.from({ length: 12 }, (_, n) => ({ value: "v" + n, label: "ZZ UX TEST " + n }));
    // The control is a plain function of its props, so the element it returns shows what the search box is given.
    const element = PublicFormDropdownControl({ field: { ...base, options, placeholder: "Search by activity or 5-digit code" } as unknown as PublicFormField, value: "", id: "x", aria: {} });
    expect(element.type).toBe(PublicSearchableSelect);
    expect(element.props.placeholder).toBe("Search by activity or 5-digit code");
    expect(element.props.options).toHaveLength(12);
  });
});
