import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormDropdownControl } from "./PublicFormDropdownControl";

const base = { id: "f1", key: "signer", type: "DROPDOWN", label: "Signer", isRequired: true, options: [], validation: null } as unknown as PublicFormField;
const draw = (field: PublicFormField) => renderToStaticMarkup(<PublicFormDropdownControl field={field} value="" id="x" aria={{}} />);

describe("PublicFormDropdownControl", () => {
  it("marks a required dropdown as required in the browser", () => {
    expect(draw(base)).toContain("required");
  });

  it("does not mark a required dropdown fed by a section as required while it has no choices (the server still asks)", () => {
    expect(draw({ ...base, validation: { optionsFromRepeatFieldKey: "name" } } as unknown as PublicFormField)).not.toContain("required");
  });
});
